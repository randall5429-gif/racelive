# RaceLive
### Real-Time Horse Racing Broadcast Graphics & Information System

---

## Project Overview

RaceLive is a custom-built horse racing graphics platform developed to support live race broadcasting and racing operations.

The system automatically generates and updates broadcast graphics directly from racing data sources, eliminating manual graphic preparation and ensuring accurate, real-time information is displayed during live events.

Built using Python, Flask, SQL, HTML, CSS, and JavaScript, RaceLive provides race-day operators with a simple web-based control interface while delivering production-ready graphics for OBS Studio and live streaming platforms.

---

## Project Highlights

- Designed, developed, and deployed independently.
- Used in live horse racing broadcasts and race-day operations.
- Generates real-time racing graphics directly from database records.
- Integrates racing information with broadcast presentation workflows.
- Eliminates manual graphic preparation and repetitive data entry.
- Provides a single source of truth for racing information across multiple outputs.
- Built to support future expansion and additional racing services.

---

## Features

### Live Racing Graphics

- Race Card Graphics
- Parade Ring Graphics
- Real-Time Runner Information
- Automatic Page Rotation
- Scratchings Management
- Early Acceptors Management
- Live Broadcast Overlays
- OBS Studio Integration
- Dynamic On-Screen Announcements

---

### Racing Information Integration

- Centralized racing database
- Automated horse and jockey information retrieval
- Race metadata synchronization
- Weight and rating management
- Runner status tracking
- Real-time updates without requiring graphic reloads

---

### Control Panel

A web-based operator dashboard that allows staff to:

- Manage race information
- Control graphic visibility
- Update runners and race metadata
- Configure display timing
- Manage parade ring presentations
- Control scrolling announcements
- Monitor race-day graphics operations

---

### Automation

The platform automates several previously manual processes:

- Graphic generation
- Data synchronization
- Broadcast preparation
- Runner information updates
- Graphic page rotation
- Race-day presentation workflows

This significantly reduces preparation time while improving data accuracy and operational consistency.

---

## Technology Stack

### Backend

- Python
- Flask
- SQL Database

### Frontend

- HTML5
- CSS3
- JavaScript

### Broadcasting

- OBS Studio
- Browser Source Overlays

---

## System Architecture

```text
Racing Database
        │
        ▼
    Flask Server
        │
 ┌──────┼──────┐
 ▼      ▼      ▼
Control Panel  API Endpoints  Graphics Engine
                       │
                       ▼
                Broadcast Graphics
                       │
                       ▼
                   OBS Studio
                       │
                       ▼
                  Live Broadcast
```

---

## My Role

This project was designed and developed independently.

Responsibilities included:

- System architecture and planning
- Database design and migration
- Backend development
- Frontend development
- Broadcast graphics development
- API development
- Data integration
- User interface design
- Deployment and maintenance
- Feature enhancement and support

---

## Business Impact

### Operational Improvements

- Reduced manual data entry requirements.
- Improved accuracy of racing information.
- Streamlined race-day broadcast preparation.
- Reduced repetitive administrative work.
- Improved consistency between operational and broadcast systems.

### Long-Term Benefits

- Scalable foundation for future racing applications.
- Centralized information management.
- Faster race-day workflow execution.
- Improved broadcast presentation quality.

---

## Screenshots

### Race Card Graphics

![Race Card](screenshots/racecardgraphic.png)

### Parade Ring Graphics

![Parade Ring](screenshots/parade.png)

### Control Panel

![Control Panel](screenshots/controlpanel.png)

---

## Future Development

Planned enhancements include:

- Additional race-day graphics packages
- Advanced statistical displays
- Intranet integration
- Expanded data visualization tools
- Mobile-friendly control interfaces
- Automated reporting features

---

## Repository Notes

This repository contains demonstration code and selected components of the RaceLive platform.

Production-specific integrations, operational data, credentials, and certain proprietary modules have been excluded for security and business confidentiality reasons.

---

## License

This repository is provided for portfolio and demonstration purposes.

All rights reserved.
