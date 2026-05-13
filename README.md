# DJOLOGBAHA™ License & Agent Registry
## Version 2.2.9

<div align="center">

![Version](https://img.shields.io/badge/version-2.2.9-blue.svg)
![License](https://img.shields.io/badge/license-Proprietary-red.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)
![Docker](https://img.shields.io/badge/docker-ready-blue.svg)
![AI](https://img.shields.io/badge/AI-Claude%20Sonnet%204-purple.svg)

**Enterprise-grade license management and agent registry system for cryptocurrency mining and recovery operations**

[🚀 Quick Start](#-quick-start) • [📚 Documentation](#-documentation) • [🔧 Features](#-features) • [🤖 AI Agents](#-ai-agents) • [📦 Deployment](#-deployment)

</div>

---

## 📋 Overview

DJOLOGBAHA™ License & Agent Registry is a comprehensive system for managing cryptocurrency mining and recovery operations. It provides multi-tier licensing, agent registry, validation services, and AI-powered support through specialized agents.

### 🎯 Key Capabilities

- **License Management**: Multi-tier system (FREE, PREMIUM, ENTERPRISE, LIFETIME)
- **Agent Registry**: Track and manage mining/recovery agents
- **Validation System**: Secure license validation with fraud detection
- **API Gateway**: RESTful API with rate limiting and authentication
- **AI Agents**: 4 specialized assistants (CTO, DLA Manager, Support, Compliance)
- **Monitoring**: Real-time metrics with Prometheus and Grafana
- **Security**: RSA-4096, AES-256-GCM, JWT authentication

---

## ✨ Features

### 🔑 License Management
- ✅ Multi-tier licensing (FREE, PREMIUM, ENTERPRISE, LIFETIME)
- ✅ Automated trial-to-paid conversion
- ✅ License activation and validation
- ✅ Hardware fingerprinting
- ✅ Quota management (agents, mining power)
- ✅ Expiration and renewal handling

### 🤖 Agent Operations
- ✅ Agent registration and deregistration
- ✅ Real-time health monitoring
- ✅ Performance metrics tracking
- ✅ Mining and recovery operations
- ✅ Multi-agent coordination

### 🛡️ Security & Compliance
- ✅ RSA-4096 encryption
- ✅ AES-256-GCM data protection
- ✅ JWT token authentication
- ✅ API key management with secrets
- ✅ GDPR & CCPA compliance
- ✅ Comprehensive audit logging

### 🤖 AI-Powered Support
- ✅ **CTO Agent** - Technical decisions and architecture
- ✅ **DLA Manager** - License operations and business workflows
- ✅ **Support Agent** - Customer service and troubleshooting
- ✅ **Compliance Agent** - Legal compliance and data protection

### 📊 Monitoring & Analytics
- ✅ Prometheus metrics collection
- ✅ Grafana dashboards
- ✅ AlertManager notifications
- ✅ Performance analytics
- ✅ Business intelligence

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + Nginx)                  │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────────┐
│              Backend API (Node.js + Express)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ License  │  │  Agent   │  │   API    │  │  AI      │   │
│  │ Manager  │  │ Registry │  │ Gateway  │  │ Agents   │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┬───────────────┐
        │            │            │               │
┌───────┴─────┐ ┌───┴───┐  ┌────┴─────┐  ┌──────┴──────┐
│   SQLite    │ │ Redis │  │   AI     │  │ Prometheus  │
│  Database   │ │ Cache │  │ Claude   │  │  + Grafana  │
└─────────────┘ └───────┘  └──────────┘  └─────────────┘
```

### Technology Stack

**Backend**: Node.js 20+, Express.js, SQLite (WAL mode), Socket.IO  
**Frontend**: React, Nginx  
**AI/ML**: Claude Sonnet 4 (Anthropic)  
**Monitoring**: Prometheus, Grafana, AlertManager  
**Infrastructure**: Docker, Redis, AWS/DigitalOcean  

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker & Docker Compose (recommended)
- SQLite3

### Docker Installation (Recommended)

```bash
# 1. Clone repository
git clone https://github.com/djologbaha/registry.git
cd registry

# 2. Configure environment
cp .env.example .env
nano .env  # Edit with your settings

# 3. Start services
docker-compose up -d

# 4. Initialize database
docker-compose exec backend node scripts/seed-data.js

# 5. Generate API key
docker-compose exec backend node scripts/generate-api-key.js
```

**Services will be available at:**
- Backend API: http://localhost:3000
- Frontend: http://localhost:3001
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3002 (admin/admin)

### Manual Installation

```bash
# 1. Clone and install
git clone https://github.com/djologbaha/registry.git
cd registry
npm install

# 2. Initialize database
chmod +x init-db.sh
./init-db.sh

# 3. Seed test data
node scripts/seed-data.js

# 4. Start backend
npm run start:backend

# 5. Start frontend (in another terminal)
npm run start:frontend
```

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```bash
# Server
NODE_ENV=production
PORT=3000

# Database
DATABASE_PATH=./data/djologbaha-registry.db

# Security (CHANGE THESE!)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
ENCRYPTION_KEY=your-32-byte-encryption-key

# AI
ANTHROPIC_API_KEY=your-anthropic-api-key
ENABLE_AI_AGENTS=true

# Redis (optional)
REDIS_URL=redis://localhost:6379

# Email
SMTP_HOST=smtp.sendgrid.net
SMTP_PASSWORD=your-sendgrid-api-key

# Monitoring
ENABLE_METRICS=true
```

### Generate Secure Secrets

```bash
# JWT Secret
openssl rand -base64 32

# Encryption Key
openssl rand -hex 32
```

---

## 🤖 AI Agents

Four specialized AI agents power intelligent automation:

### 1️⃣ CTO Agent
**Role**: Chief Technology Officer  
**Expertise**: Technical architecture, code review, security, performance

```
Query: "How should we implement caching?"
→ CTO provides technical analysis with code examples
```

### 2️⃣ DLA Manager
**Role**: Digital License Administrator  
**Expertise**: License operations, agent management, business workflows

```
Query: "Upgrade my license to PREMIUM"
→ DLA Manager handles upgrade process automatically
```

### 3️⃣ Support Agent
**Role**: Customer Support Specialist  
**Expertise**: Troubleshooting, user assistance, issue resolution

```
Query: "My agent keeps disconnecting"
→ Support diagnoses and provides solutions
```

### 4️⃣ Compliance Agent
**Role**: Legal & Privacy Officer  
**Expertise**: GDPR/CCPA, data protection, privacy requests

```
Query: "Delete all my data (GDPR request)"
→ Compliance processes data deletion request properly
```

📖 **Full Documentation**: [AI-AGENTS.md](docs/AI-AGENTS.md)

---

## 📖 API Documentation

### Authentication

```bash
curl -H "X-API-Key: YOUR_API_KEY" \
     -H "X-API-Secret: YOUR_SECRET" \
     https://api.djologbaha.com/v1/licenses
```

### Key Endpoints

**Licenses**
- `GET /api/v1/licenses` - List licenses
- `POST /api/v1/licenses` - Create license
- `POST /api/v1/licenses/:key/validate` - Validate license

**Agents**
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Register agent
- `GET /api/v1/agents/:id/health` - Health check

**API Keys**
- `POST /api/v1/api-keys` - Generate API key
- `DELETE /api/v1/api-keys/:key` - Revoke key

📖 **Full API Reference**: [API.md](docs/API.md)

---

## 📦 Deployment

### Production Deployment

```bash
# Using deployment script
./scripts/deploy.sh production

# Manual Docker deployment
docker-compose -f docker/docker-compose.prod.yml up -d

# Check health
curl http://localhost:3000/health
```

### Cloud Deployment

**AWS EC2**:
```bash
# Launch instance, then:
sudo apt update && sudo apt install docker.io docker-compose
git clone https://github.com/djologbaha/registry.git
cd registry && ./scripts/deploy.sh production
```

**DigitalOcean**:
```bash
# Create droplet, then deploy with one-click script
curl -sSL https://deploy.djologbaha.com/install.sh | bash
```

📖 **Full Deployment Guide**: [DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## 📊 Monitoring

### Prometheus Metrics

Access: http://localhost:9090

Key metrics:
- `api_requests_total` - Total API requests
- `license_validations_total` - Validations
- `agent_operations_total` - Agent operations
- `api_request_duration_seconds` - Latency

### Grafana Dashboards

Access: http://localhost:3002 (admin/admin)

Pre-configured dashboards:
- System Overview
- API Performance
- License Analytics
- Agent Monitoring

### Alerts

AlertManager: http://localhost:9093

Configured alerts:
- High error rates
- Slow responses
- Security incidents
- Resource exhaustion

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# Coverage report
npm run test:coverage
```

---

## 🔒 Security

### Security Features

✅ RSA-4096 encryption for keys  
✅ AES-256-GCM for data  
✅ JWT authentication  
✅ API key + secret system  
✅ Rate limiting  
✅ Input validation  
✅ SQL injection prevention  
✅ XSS protection  

### Security Best Practices

1. Change default secrets in `.env`
2. Use strong API keys (32+ chars)
3. Enable HTTPS in production
4. Rotate secrets regularly
5. Monitor security alerts
6. Keep dependencies updated

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [README.md](README.md) | This file |
| [API.md](docs/API.md) | Complete API reference |
| [AI-AGENTS.md](docs/AI-AGENTS.md) | AI agents documentation |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deployment guide |
| [TECHNICAL_DOC.md](TECHNICAL_DOC.md) | Database documentation |

---

## 🛠️ Scripts

### Database

```bash
# Initialize database
./init-db.sh  # Linux/Mac
.\init-db.ps1  # Windows

# Seed test data
node scripts/seed-data.js
```

### API Keys

```bash
# Generate API key (interactive)
node scripts/generate-api-key.js

# Generate API key (automated)
node scripts/generate-api-key.js --non-interactive \
  --name="My App" --type=DEVELOPER
```

### Backup

```bash
# Manual backup
./scripts/backup.sh

# Restore from backup
./scripts/restore.sh backups/dla-registry-backup-*.db
```

### Deployment

```bash
# Deploy to production
./scripts/deploy.sh production

# Deploy to staging
./scripts/deploy.sh staging
```

---

## 🤝 Contributing

We welcome contributions!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open a Pull Request

### Development Guidelines

- Follow existing code style
- Write tests for new features
- Update documentation
- Keep commits atomic

---

## 📝 License

© 2024-2025 DJOLOGBAHA™. All rights reserved.

This is proprietary software. Unauthorized copying, distribution, or use is strictly prohibited.

---

## 📧 Support

### Contact

- **Email**: support@djologbaha.com
- **Documentation**: https://docs.djologbaha.com
- **GitHub Issues**: https://github.com/djologbaha/registry/issues
- **Discord**: https://discord.gg/djologbaha

### Support Tiers

| Tier | Response Time | Channels |
|------|---------------|----------|
| FREE | 48 hours | Email, GitHub |
| PREMIUM | 24 hours | Email, Chat, GitHub |
| ENTERPRISE | 4 hours | Email, Chat, Phone, Slack |

---

## 🙏 Acknowledgments

- [Anthropic](https://anthropic.com) for Claude AI
- The open-source community
- All contributors and testers
- Early adopters and beta users

---

## 📊 Project Stats

![GitHub stars](https://img.shields.io/github/stars/djologbaha/registry?style=social)
![GitHub forks](https://img.shields.io/github/forks/djologbaha/registry?style=social)
![GitHub issues](https://img.shields.io/github/issues/djologbaha/registry)
![GitHub pull requests](https://img.shields.io/github/issues-pr/djologbaha/registry)

---

## 🗺️ Roadmap

### v2.3.0 (Q2 2025)
- Multi-language support
- Voice interface for AI agents
- Advanced analytics dashboard
- Blockchain integration

### v3.0.0 (Q4 2025)
- Distributed architecture
- Multi-tenancy support
- Advanced fraud detection
- Mobile apps (iOS/Android)

---

<div align="center">

**Made with ❤️ by the DJOLOGBAHA™ Team**

[Website](https://djologbaha.com) • [Documentation](https://docs.djologbaha.com) • [Twitter](https://twitter.com/djologbaha) • [Discord](https://discord.gg/djologbaha)

⭐ **Star us on GitHub** — it motivates us a lot!

</div>