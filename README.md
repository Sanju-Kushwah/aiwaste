<<<<<<< HEAD
# AI Smart Waste Management System

This project is a comprehensive full-stack prototype for an AI-based smart waste management system specifically designed for Bhopal city. It includes advanced features for waste classification, photo documentation, and city-specific analytics.

## 🌟 Key Features

- **AI-Powered Analytics**: Predictive fill levels and anomaly detection
- **Waste Classification**: 8 different waste types with visual indicators
- **Photo Documentation**: Upload and store waste condition photos
- **Bhopal City Integration**: Location-specific data and zone management
- **Real-time Monitoring**: GPS-enabled bin tracking
- **Smart Recommendations**: AI-driven maintenance and pickup suggestions

## 🏛️ Bhopal City Focus

- **25 Active Zones**: Comprehensive coverage across Bhopal
- **Population**: 2.37 million residents
- **Daily Waste**: 450 tons processed
- **Area Coverage**: 463 km²
- **Smart Bins**: GPS-enabled waste monitoring

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas account)

### Database Setup

1. **Local MongoDB:**
   - Install MongoDB Community Server from [mongodb.com](https://www.mongodb.com/try/download/community)
   - Start MongoDB service

2. **MongoDB Atlas (Cloud):**
   - Create account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
   - Create a cluster and get connection string
   - Update `MONGODB_URI` in `.env` file

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set up environment variables (copy `.env` and update as needed)

3. Start both services:

   ```bash
   npm run dev
   ```

4. Open the frontend address shown by Vite, usually `http://localhost:5173`.

## Backend API

### Bin Management

- `GET /api/bins` - List all bins with AI predictions and anomaly detection
- `PUT /api/bins/:id` - Update bin fill levels (IoT sensor integration)
- `POST /api/reports` - Create detailed reports with photos and waste types

### AI Features

- `GET /api/optimize` - Get optimized pickup routes
- `GET /api/recommendations` - AI-generated maintenance suggestions
- `GET /api/analytics` - System-wide analytics and predictions

### Waste Management

- `GET /api/waste-types` - List all waste categories
- `POST /api/waste-types` - Add new waste type categories
- `POST /api/upload` - Upload waste condition photos

### Bhopal City Data

- `GET /api/bhopal/zones` - List all active zones in Bhopal
- `GET /api/bhopal/stats` - City-wide waste management statistics
- `GET /api/reports` - Historical reports with photos and classifications

## Database Models

### Bin Model

- `location`: String (required)
- `fill`: Number 0-100 (required)
- `status`: Enum ['Active', 'Needs Pickup', 'Critical']
- `lastUpdated`: Date
- `history`: Array of fill readings with timestamps
- `latitude/longitude`: GPS coordinates
- `wasteTypes`: Array of waste type references
- `photos`: Array of photo URLs
- `city`: String (default: 'Bhopal')
- `zone`: String (Bhopal zone)
- `capacity`: Number (liters)

### Report Model

- `binId`: Reference to Bin document
- `location`: String
- `fill`: Number
- `timestamp`: Date
- `reportedBy`: String (optional)
- `notes`: String (optional)
- `wasteTypes`: Array of waste type references
- `photos`: Array of photo URLs
- `priority`: Enum ['Low', 'Medium', 'High', 'Critical']
- `status`: Enum ['Pending', 'In Progress', 'Completed']

### Waste Type Model

- `name`: String (required)
- `description`: String
- `color`: Hex color code
- `icon`: Emoji or icon identifier
- `recyclable`: Boolean
- `hazardous`: Boolean
=======

>>>>>>> d245e4ed40308be82f59f78cd2ef8d62f73576cc
