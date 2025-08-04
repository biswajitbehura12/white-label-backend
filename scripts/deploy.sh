#!/bin/bash

# White Label Platform - Deployment Script
# This script automates the deployment of applications to AWS instances

set -e

# Configuration
INSTANCE_IP=""
SSH_KEY_PATH=""
REPO_URL=""
REPO_NAME=""
BRANCH="main"
ENV_FILE=""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to show usage
show_usage() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  -i, --instance-ip IP        AWS instance IP address"
    echo "  -k, --ssh-key PATH          Path to SSH private key"
    echo "  -r, --repo-url URL          Git repository URL"
    echo "  -n, --repo-name NAME        Repository name"
    echo "  -b, --branch BRANCH         Git branch (default: main)"
    echo "  -e, --env-file PATH         Path to environment file"
    echo "  -h, --help                  Show this help message"
    echo ""
    echo "Example:"
    echo "  $0 -i 1.2.3.4 -k ~/.ssh/key.pem -r https://github.com/user/repo.git -n myapp -e .env.prod"
}

# Function to parse command line arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -i|--instance-ip)
                INSTANCE_IP="$2"
                shift 2
                ;;
            -k|--ssh-key)
                SSH_KEY_PATH="$2"
                shift 2
                ;;
            -r|--repo-url)
                REPO_URL="$2"
                shift 2
                ;;
            -n|--repo-name)
                REPO_NAME="$2"
                shift 2
                ;;
            -b|--branch)
                BRANCH="$2"
                shift 2
                ;;
            -e|--env-file)
                ENV_FILE="$2"
                shift 2
                ;;
            -h|--help)
                show_usage
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                show_usage
                exit 1
                ;;
        esac
    done
}

# Function to validate required parameters
validate_params() {
    if [[ -z "$INSTANCE_IP" ]]; then
        print_error "Instance IP is required"
        exit 1
    fi
    
    if [[ -z "$SSH_KEY_PATH" ]]; then
        print_error "SSH key path is required"
        exit 1
    fi
    
    if [[ -z "$REPO_URL" ]]; then
        print_error "Repository URL is required"
        exit 1
    fi
    
    if [[ -z "$REPO_NAME" ]]; then
        print_error "Repository name is required"
        exit 1
    fi
    
    if [[ ! -f "$SSH_KEY_PATH" ]]; then
        print_error "SSH key file not found: $SSH_KEY_PATH"
        exit 1
    fi
    
    if [[ -n "$ENV_FILE" && ! -f "$ENV_FILE" ]]; then
        print_error "Environment file not found: $ENV_FILE"
        exit 1
    fi
}

# Function to execute SSH command
ssh_exec() {
    local command="$1"
    ssh -i "$SSH_KEY_PATH" -o StrictHostKeyChecking=no -o ConnectTimeout=10 "ec2-user@$INSTANCE_IP" "$command"
}

# Function to check instance connectivity
check_connectivity() {
    print_status "Checking instance connectivity..."
    
    if ! ssh_exec "echo 'Connection successful'" > /dev/null 2>&1; then
        print_error "Cannot connect to instance $INSTANCE_IP"
        exit 1
    fi
    
    print_success "Instance connectivity verified"
}

# Function to check required software
check_requirements() {
    print_status "Checking required software on instance..."
    
    # Check Node.js
    if ! ssh_exec "node --version" > /dev/null 2>&1; then
        print_error "Node.js not found on instance"
        exit 1
    fi
    
    # Check PM2
    if ! ssh_exec "pm2 --version" > /dev/null 2>&1; then
        print_error "PM2 not found on instance"
        exit 1
    fi
    
    # Check Git
    if ! ssh_exec "git --version" > /dev/null 2>&1; then
        print_error "Git not found on instance"
        exit 1
    fi
    
    print_success "All required software found"
}

# Function to deploy application
deploy_application() {
    print_status "Starting deployment of $REPO_NAME..."
    
    local app_dir="/var/www/$REPO_NAME"
    
    # Check if repository exists
    if ssh_exec "test -d $app_dir"; then
        print_status "Repository exists, pulling latest changes..."
        ssh_exec "cd $app_dir && git fetch origin && git checkout $BRANCH && git pull origin $BRANCH"
    else
        print_status "Cloning repository..."
        ssh_exec "cd /var/www && git clone -b $BRANCH $REPO_URL $REPO_NAME"
    fi
    
    # Install dependencies
    print_status "Installing dependencies..."
    ssh_exec "cd $app_dir && npm install --production"
    
    # Setup environment variables
    if [[ -n "$ENV_FILE" ]]; then
        print_status "Setting up environment variables..."
        scp -i "$SSH_KEY_PATH" -o StrictHostKeyChecking=no "$ENV_FILE" "ec2-user@$INSTANCE_IP:$app_dir/.env"
    fi
    
    # Build application (if build script exists)
    if ssh_exec "cd $app_dir && test -f package.json && grep -q '\"build\"' package.json"; then
        print_status "Building application..."
        ssh_exec "cd $app_dir && npm run build"
    fi
    
    # Stop existing PM2 process
    print_status "Stopping existing PM2 process..."
    ssh_exec "pm2 delete $REPO_NAME 2>/dev/null || true"
    
    # Start application with PM2
    print_status "Starting application with PM2..."
    ssh_exec "cd $app_dir && pm2 start npm --name $REPO_NAME -- start"
    
    # Save PM2 configuration
    ssh_exec "pm2 save"
    
    print_success "Application deployed successfully"
}

# Function to setup Nginx configuration
setup_nginx() {
    print_status "Setting up Nginx configuration..."
    
    local nginx_config="/etc/nginx/sites-available/$REPO_NAME"
    local nginx_enabled="/etc/nginx/sites-enabled/$REPO_NAME"
    
    # Create Nginx configuration
    ssh_exec "sudo tee $nginx_config << 'EOF'
server {
    listen 80;
    server_name $REPO_NAME.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF"
    
    # Enable site
    ssh_exec "sudo ln -sf $nginx_config $nginx_enabled"
    
    # Test Nginx configuration
    if ssh_exec "sudo nginx -t"; then
        ssh_exec "sudo systemctl reload nginx"
        print_success "Nginx configuration updated"
    else
        print_error "Nginx configuration test failed"
        exit 1
    fi
}

# Function to check deployment status
check_deployment() {
    print_status "Checking deployment status..."
    
    # Check PM2 status
    local pm2_status=$(ssh_exec "pm2 status $REPO_NAME --no-daemon")
    if echo "$pm2_status" | grep -q "online"; then
        print_success "PM2 process is running"
    else
        print_error "PM2 process is not running"
        echo "$pm2_status"
        exit 1
    fi
    
    # Check application logs
    print_status "Recent application logs:"
    ssh_exec "pm2 logs $REPO_NAME --lines 10 --nostream"
}

# Function to cleanup
cleanup() {
    print_status "Cleaning up..."
    # Add any cleanup tasks here
}

# Main function
main() {
    print_status "Starting White Label Platform deployment..."
    
    # Parse arguments
    parse_args "$@"
    
    # Validate parameters
    validate_params
    
    # Check connectivity
    check_connectivity
    
    # Check requirements
    check_requirements
    
    # Deploy application
    deploy_application
    
    # Setup Nginx
    setup_nginx
    
    # Check deployment
    check_deployment
    
    print_success "Deployment completed successfully!"
    print_status "Application should be available at: http://$REPO_NAME.yourdomain.com"
}

# Trap to cleanup on exit
trap cleanup EXIT

# Run main function with all arguments
main "$@" 