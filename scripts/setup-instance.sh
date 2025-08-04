#!/bin/bash

# White Label Platform - Instance Setup Script
# This script installs and configures all required software on AWS instances

set -e

echo "🚀 Starting White Label Platform instance setup..."

# Update system packages
echo "📦 Updating system packages..."
sudo yum update -y

# Install essential packages
echo "🔧 Installing essential packages..."
sudo yum install -y \
    git \
    wget \
    curl \
    unzip \
    vim \
    htop \
    nginx \
    certbot \
    python3-certbot-nginx

# Install Node.js 18.x
echo "📦 Installing Node.js 18.x..."
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install PM2 globally
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Install MongoDB Community Edition
echo "📦 Installing MongoDB Community Edition..."
sudo tee /etc/yum.repos.d/mongodb-org-6.0.repo << EOF
[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc
EOF

sudo yum install -y mongodb-org

# Start and enable MongoDB
echo "🔧 Starting MongoDB..."
sudo systemctl start mongod
sudo systemctl enable mongod

# Configure MongoDB
echo "🔧 Configuring MongoDB..."
sudo tee /etc/mongod.conf << EOF
systemLog:
  destination: file
  path: /var/log/mongodb/mongod.log
  logAppend: true
storage:
  dbPath: /var/lib/mongo
  journal:
    enabled: true
processManagement:
  timeZoneInfo: /usr/share/zoneinfo
net:
  port: 27017
  bindIp: 0.0.0.0
security:
  authorization: enabled
replication:
  replSetName: rs0
EOF

sudo systemctl restart mongod

# Configure Nginx
echo "🔧 Configuring Nginx..."
sudo tee /etc/nginx/nginx.conf << EOF
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '\$remote_addr - \$remote_user [\$time_local] "\$request" '
                      '\$status \$body_bytes_sent "\$http_referer" '
                      '"\$http_user_agent" "\$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    include /etc/nginx/conf.d/*.conf;
    include /etc/nginx/sites-enabled/*;
}
EOF

# Create sites-available and sites-enabled directories
sudo mkdir -p /etc/nginx/sites-available
sudo mkdir -p /etc/nginx/sites-enabled

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Configure firewall
echo "🔧 Configuring firewall..."
sudo yum install -y firewalld
sudo systemctl start firewalld
sudo systemctl enable firewalld

# Allow required ports
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=27017/tcp
sudo firewall-cmd --permanent --add-port=22/tcp
sudo firewall-cmd --reload

# Create application directory
echo "📁 Creating application directory..."
sudo mkdir -p /var/www
sudo chown ec2-user:ec2-user /var/www

# Setup PM2 startup script
echo "🔧 Setting up PM2 startup script..."
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user

# Create log directories
echo "📁 Creating log directories..."
sudo mkdir -p /var/log/white-label
sudo chown ec2-user:ec2-user /var/log/white-label

# Install additional tools
echo "📦 Installing additional tools..."
sudo yum install -y \
    jq \
    tree \
    net-tools \
    telnet

# Setup monitoring
echo "📊 Setting up basic monitoring..."
sudo tee /usr/local/bin/monitor.sh << 'EOF'
#!/bin/bash
echo "=== System Status ==="
echo "Date: $(date)"
echo "Uptime: $(uptime)"
echo "Memory: $(free -h)"
echo "Disk: $(df -h /)"
echo "=== Services ==="
echo "MongoDB: $(systemctl is-active mongod)"
echo "Nginx: $(systemctl is-active nginx)"
echo "=== PM2 Processes ==="
pm2 status
EOF

sudo chmod +x /usr/local/bin/monitor.sh

# Create a simple health check endpoint
echo "🔧 Creating health check endpoint..."
sudo tee /var/www/health.html << EOF
<!DOCTYPE html>
<html>
<head>
    <title>White Label Platform - Health Check</title>
</head>
<body>
    <h1>✅ White Label Platform Instance is Running</h1>
    <p>Instance ID: $(curl -s http://169.254.169.254/latest/meta-data/instance-id)</p>
    <p>Timestamp: $(date)</p>
    <p>Uptime: $(uptime)</p>
</body>
</html>
EOF

# Configure Nginx to serve health check
sudo tee /etc/nginx/conf.d/health.conf << EOF
server {
    listen 80;
    server_name _;
    
    location /health {
        alias /var/www/health.html;
    }
    
    location / {
        return 404;
    }
}
EOF

sudo systemctl reload nginx

echo "✅ Instance setup completed successfully!"
echo ""
echo "📋 Summary of installed services:"
echo "  - Node.js 18.x"
echo "  - PM2 (Process Manager)"
echo "  - MongoDB Community Edition 6.0"
echo "  - Nginx (Web Server)"
echo "  - Certbot (SSL Certificates)"
echo "  - Firewall (firewalld)"
echo ""
echo "🔧 Next steps:"
echo "  1. Configure MongoDB replica set"
echo "  2. Create admin user for MongoDB"
echo "  3. Setup SSL certificates"
echo "  4. Deploy applications"
echo ""
echo "📊 To check system status, run: /usr/local/bin/monitor.sh"
echo "🏥 Health check available at: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)/health" 