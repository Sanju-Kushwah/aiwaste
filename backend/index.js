const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 4000;

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Database connection
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-waste-db';
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Schemas
const wasteTypeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  color: { type: String, default: '#666666' },
  icon: String,
  recyclable: { type: Boolean, default: false },
  hazardous: { type: Boolean, default: false }
});

const binSchema = new mongoose.Schema({
  location: { type: String, required: true },
  fill: { type: Number, required: true, min: 0, max: 100 },
  status: { type: String, enum: ['Active', 'Needs Pickup', 'Critical'], default: 'Active' },
  lastUpdated: { type: Date, default: Date.now },
  history: [{
    fill: Number,
    timestamp: { type: Date, default: Date.now }
  }],
  latitude: Number,
  longitude: Number,
  sensorId: String,
  wasteTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'WasteType' }],
  photos: [{ type: String }], // Array of photo URLs
  city: { type: String, default: 'Bhopal' },
  zone: String,
  capacity: { type: Number, default: 100 }, // in liters
  installationDate: { type: Date, default: Date.now },
  lastMaintenance: Date,
  maintenanceNotes: String
});

const reportSchema = new mongoose.Schema({
  binId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bin' },
  location: String,
  fill: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
  reportedBy: String,
  notes: String,
  wasteTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'WasteType' }],
  photos: [{ type: String }], // Array of photo URLs
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
  assignedTo: String,
  estimatedPickupTime: Date
});

const Bin = mongoose.model('Bin', binSchema);
const Report = mongoose.model('Report', reportSchema);
const WasteType = mongoose.model('WasteType', wasteTypeSchema);

// Bhopal City Data
const bhopalZones = [
  'Arera Colony', 'BHEL', 'TT Nagar', 'MP Nagar', 'Kolar Road',
  'Habibganj', 'Shatabdi', 'Jahangirabad', 'Ayodhya Nagar', 'Bagh Sewania',
  'Bairagarh', 'Berasia Road', 'Bhopal Ganj', 'Chhola Road', 'Gulmohar',
  'Indrapuri', 'Jatkhedi', 'Katara Hills', 'Kolar', 'Lalghati',
  'Misrod', 'Piplani', 'Raisen Road', 'Shahpura', 'Shyamla Hills'
];

const bhopalAreas = [
  // Arera Colony Zone
  { name: 'Arera Colony', zone: 'Arera Colony', landmarks: 'DB City Mall, Habibganj Railway Station nearby' },
  { name: 'Shatabdi', zone: 'Arera Colony', landmarks: 'DB City Mall, Arera Hills' },
  { name: 'Gulmohar', zone: 'Arera Colony', landmarks: 'Gulmohar Colony, Near Arera Colony' },

  // TT Nagar Zone
  { name: 'TT Nagar', zone: 'TT Nagar', landmarks: 'TT Nagar Main Road, Near DB City' },
  { name: 'Jahangirabad', zone: 'TT Nagar', landmarks: 'Jahangirabad Palace, Jahangirabad Fort' },
  { name: 'Ayodhya Nagar', zone: 'TT Nagar', landmarks: 'Ayodhya Bypass, Near TT Nagar' },

  // MP Nagar Zone
  { name: 'MP Nagar', zone: 'MP Nagar', landmarks: 'MP Nagar Zone 1, DB City Mall' },
  { name: 'Kolar Road', zone: 'MP Nagar', landmarks: 'Kolar Road, Near MP Nagar' },
  { name: 'Katara Hills', zone: 'MP Nagar', landmarks: 'Katara Hills, Upper Lake view' },

  // BHEL Zone
  { name: 'BHEL', zone: 'BHEL', landmarks: 'BHEL Township, BHEL Hospital' },
  { name: 'Piplani', zone: 'BHEL', landmarks: 'Piplani Petrol Pump, BHEL area' },
  { name: 'Bagh Sewania', zone: 'BHEL', landmarks: 'Bagh Sewania, Near BHEL' },

  // Old City Areas
  { name: 'Habibganj', zone: 'Habibganj', landmarks: 'Habibganj Railway Station, Old City' },
  { name: 'Bhopal Ganj', zone: 'Habibganj', landmarks: 'Bhopal Ganj, Old City Market' },
  { name: 'Chhola Road', zone: 'Habibganj', landmarks: 'Chhola Road, Near Habibganj' },

  // South Bhopal
  { name: 'Indrapuri', zone: 'Indrapuri', landmarks: 'Indrapuri, Near Airport Road' },
  { name: 'Jatkhedi', zone: 'Indrapuri', landmarks: 'Jatkhedi, Airport Road' },
  { name: 'Misrod', zone: 'Indrapuri', landmarks: 'Misrod, Near Airport' },

  // East Bhopal
  { name: 'Lalghati', zone: 'Lalghati', landmarks: 'Lalghati, Near Railway Station' },
  { name: 'Bairagarh', zone: 'Lalghati', landmarks: 'Bairagarh, Industrial Area' },
  { name: 'Berasia Road', zone: 'Lalghati', landmarks: 'Berasia Road, Highway Area' },

  // North Bhopal
  { name: 'Shahpura', zone: 'Shahpura', landmarks: 'Shahpura Lake, Shahpura Hills' },
  { name: 'Shyamla Hills', zone: 'Shahpura', landmarks: 'Shyamla Hills, Upper Lake' },
  { name: 'Kolar', zone: 'Shahpura', landmarks: 'Kolar Dam, Kolar Village' },

  // Additional Areas
  { name: 'Raisen Road', zone: 'Raisen Road', landmarks: 'Raisen Road, Highway Area' }
];

const wasteTypesData = [
  { name: 'Organic', description: 'Food waste, garden waste, biodegradable materials', color: '#8B4513', icon: '🌱', recyclable: false, hazardous: false },
  { name: 'Plastic', description: 'Plastic bottles, bags, containers', color: '#FF6B35', icon: '🛍️', recyclable: true, hazardous: false },
  { name: 'Paper', description: 'Newspapers, cardboard, office paper', color: '#4A90E2', icon: '📄', recyclable: true, hazardous: false },
  { name: 'Glass', description: 'Glass bottles, jars, broken glass', color: '#7ED321', icon: '🥤', recyclable: true, hazardous: false },
  { name: 'Metal', description: 'Cans, foil, metal containers', color: '#F5A623', icon: '🥫', recyclable: true, hazardous: false },
  { name: 'Electronic', description: 'Batteries, old electronics, wires', color: '#9013FE', icon: '🔋', recyclable: true, hazardous: true },
  { name: 'Medical', description: 'Medical waste, syringes, bandages', color: '#D0021B', icon: '🏥', recyclable: false, hazardous: true },
  { name: 'Construction', description: 'Concrete, bricks, wood, metal scraps', color: '#9B9B9B', icon: '🏗️', recyclable: true, hazardous: false }
];

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Serve uploaded files

// AI-like functions
function predictFillLevel(bin) {
  // Simple linear prediction based on history
  if (bin.history.length < 2) return bin.fill + Math.random() * 10;
  const recent = bin.history.slice(-5);
  const avgIncrease = recent.reduce((sum, h, i) => {
    if (i === 0) return sum;
    return sum + (h.fill - recent[i-1].fill);
  }, 0) / (recent.length - 1);
  return Math.min(100, Math.max(0, bin.fill + avgIncrease));
}

function detectAnomaly(bin) {
  if (bin.history.length < 3) return false;
  const recent = bin.history.slice(-3);
  const avg = recent.reduce((sum, h) => sum + h.fill, 0) / recent.length;
  const variance = recent.reduce((sum, h) => sum + Math.pow(h.fill - avg, 2), 0) / recent.length;
  const stdDev = Math.sqrt(variance);
  return Math.abs(bin.fill - avg) > 2 * stdDev;
}

function optimizeRoute(bins) {
  // Simple priority-based sorting (AI could use TSP algorithm)
  return bins
    .slice()
    .sort((a, b) => b.fill - a.fill)
    .map((bin) => ({ id: bin.id, location: bin.location, fill: bin.fill, status: bin.status, priority: bin.fill >= 85 ? 'High' : bin.fill >= 60 ? 'Medium' : 'Low' }));
}

function generateRecommendations(bins) {
  const recommendations = [];
  bins.forEach(bin => {
    if (bin.fill >= 85) {
      recommendations.push({ binId: bin.id, action: 'Immediate pickup required', reason: 'Critical fill level' });
    } else if (detectAnomaly(bin)) {
      recommendations.push({ binId: bin.id, action: 'Inspect for issues', reason: 'Unusual fill pattern detected' });
    } else if (predictFillLevel(bin) >= 80) {
      recommendations.push({ binId: bin.id, action: 'Schedule pickup soon', reason: 'Predicted high fill level' });
    }
  });
  return recommendations;
}

app.get('/api/bins', async (req, res) => {
  try {
    const bins = await Bin.find();
    const binsWithAI = bins.map(bin => ({
      id: bin._id,
      location: bin.location,
      fill: bin.fill,
      status: bin.status,
      lastUpdated: bin.lastUpdated,
      predictedFill: Math.round(predictFillLevel(bin)),
      anomaly: detectAnomaly(bin),
      latitude: bin.latitude,
      longitude: bin.longitude
    }));
    res.json(binsWithAI);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bins' });
  }
});

app.post('/api/report', async (req, res) => {
  try {
    const { location, fill, latitude, longitude, reportedBy, notes } = req.body;
    if (!location || fill == null) {
      return res.status(400).json({ error: 'location and fill are required' });
    }

    const status = fill >= 85 ? 'Critical' : fill >= 60 ? 'Needs Pickup' : 'Active';
    const bin = new Bin({
      location,
      fill,
      status,
      latitude,
      longitude,
      history: [{ fill, timestamp: new Date() }]
    });

    await bin.save();

    const report = new Report({
      binId: bin._id,
      location,
      fill,
      reportedBy,
      notes
    });

    await report.save();

    res.status(201).json({ message: 'Report received', report: bin });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create report' });
  }
});

app.put('/api/bins/:id', async (req, res) => {
  try {
    const { fill, latitude, longitude } = req.body;
    const bin = await Bin.findById(req.params.id);
    if (!bin) return res.status(404).json({ error: 'Bin not found' });
    
    bin.history.push({ fill: bin.fill, timestamp: bin.lastUpdated });
    bin.fill = fill;
    bin.status = fill >= 85 ? 'Critical' : fill >= 60 ? 'Needs Pickup' : 'Active';
    bin.lastUpdated = new Date();
    if (latitude) bin.latitude = latitude;
    if (longitude) bin.longitude = longitude;

    await bin.save();
    res.json({ message: 'Bin updated', bin });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update bin' });
  }
});

app.get('/api/optimize', async (req, res) => {
  try {
    const bins = await Bin.find();
    const route = optimizeRoute(bins);
    res.json({ route, estimatedTime: route.length * 15 }); // 15 min per bin
  } catch (error) {
    res.status(500).json({ error: 'Failed to optimize route' });
  }
});

app.get('/api/recommendations', async (req, res) => {
  try {
    const bins = await Bin.find();
    const recommendations = generateRecommendations(bins);
    res.json({ recommendations });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

app.get('/api/analytics', async (req, res) => {
  try {
    const bins = await Bin.find();
    const totalBins = bins.length;
    const criticalBins = bins.filter(b => b.status === 'Critical').length;
    const avgFill = totalBins > 0 ? bins.reduce((sum, b) => sum + b.fill, 0) / totalBins : 0;
    const anomalies = bins.filter(b => detectAnomaly(b)).length;
    
    res.json({
      summary: {
        totalBins,
        criticalBins,
        avgFill: Math.round(avgFill),
        anomalies
      },
      predictions: bins.map(b => ({
        id: b._id,
        location: b.location,
        currentFill: b.fill,
        predictedFill: Math.round(predictFillLevel(b))
      }))
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

app.get('/api/reports', async (req, res) => {
  try {
    const reports = await Report.find().populate('binId').populate('wasteTypes').sort({ timestamp: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Waste Types Management
app.get('/api/waste-types', async (req, res) => {
  try {
    const wasteTypes = await WasteType.find();
    res.json(wasteTypes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch waste types' });
  }
});

app.post('/api/waste-types', async (req, res) => {
  try {
    const wasteType = new WasteType(req.body);
    await wasteType.save();
    res.status(201).json(wasteType);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create waste type' });
  }
});

// Photo Upload Endpoint
app.post('/api/upload', upload.single('photo'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const photoUrl = `/uploads/${req.file.filename}`;
    res.json({ photoUrl, filename: req.file.filename });
  } catch (error) {
    res.status(500).json({ error: 'Failed to upload photo' });
  }
});

// Bhopal City Data
app.get('/api/bhopal/zones', (req, res) => {
  res.json({ zones: bhopalZones });
});

app.get('/api/bhopal/areas', (req, res) => {
  res.json({
    areas: bhopalAreas,
    guidance: {
      title: "How to Enter Location",
      steps: [
        "Select from the area list below or start typing",
        "Include nearby landmarks for better accuracy",
        "Use specific street names when possible",
        "Mention zone name if known (e.g., 'MP Nagar Zone 1')"
      ],
      tips: [
        "Be specific: 'DB City Mall area' instead of just 'Mall'",
        "Include directions: 'Near Habibganj Station'",
        "Use local landmarks: 'Opposite BHEL Hospital'",
        "Mention colony/block: 'Arera Colony Block A'"
      ]
    }
  });
});

app.get('/api/bhopal/stats', async (req, res) => {
  try {
    const bins = await Bin.find({ city: 'Bhopal' });
    const zoneStats = {};

    bins.forEach(bin => {
      if (!zoneStats[bin.zone]) {
        zoneStats[bin.zone] = { totalBins: 0, avgFill: 0, criticalBins: 0 };
      }
      zoneStats[bin.zone].totalBins++;
      zoneStats[bin.zone].avgFill += bin.fill;
      if (bin.status === 'Critical') zoneStats[bin.zone].criticalBins++;
    });

    // Calculate averages
    Object.keys(zoneStats).forEach(zone => {
      zoneStats[zone].avgFill = Math.round(zoneStats[zone].avgFill / zoneStats[zone].totalBins);
    });

    res.json({
      city: 'Bhopal',
      totalBins: bins.length,
      zones: zoneStats,
      population: 2370000, // Approximate population
      area: '463 km²',
      wasteGeneration: '450 tons/day' // Approximate
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Bhopal stats' });
  }
});

// Enhanced report creation with photos and waste types
app.post('/api/reports', async (req, res) => {
  try {
    const { binId, location, fill, reportedBy, wasteTypes, priority } = req.body;

    // Validate required fields
    if (!location || fill == null) {
      return res.status(400).json({ error: 'Location and fill level are required' });
    }

    if (fill < 0 || fill > 100) {
      return res.status(400).json({ error: 'Fill level must be between 0 and 100' });
    }

    let parsedWasteTypes = [];
    if (wasteTypes) {
      try {
        parsedWasteTypes = JSON.parse(wasteTypes);
        // Convert string IDs to ObjectIds
        parsedWasteTypes = parsedWasteTypes.map(id => new mongoose.Types.ObjectId(id));
      } catch (parseError) {
        return res.status(400).json({ error: 'Invalid waste types format' });
      }
    }

    const report = new Report({
      binId,
      location,
      fill: Number(fill),
      reportedBy,
      wasteTypes: parsedWasteTypes,
      priority: priority || 'Medium'
    });

    await report.save();
    await report.populate('binId wasteTypes');

    res.status(201).json({ message: 'Report created successfully', report });
  } catch (error) {
    console.error('Report creation error:', error);
    res.status(500).json({ error: 'Failed to create report: ' + error.message });
  }
});

// Initialize database and start server
const initializeApp = async () => {
  await connectDB();

  // Seed waste types if not exist
  const wasteTypeCount = await WasteType.countDocuments();
  if (wasteTypeCount === 0) {
    await WasteType.insertMany(wasteTypesData);
    console.log('Waste types seeded');
  }

  // Seed initial bins with Bhopal data if database is empty
  const binCount = await Bin.countDocuments();
  if (binCount === 0) {
    const wasteTypes = await WasteType.find();
    const initialBins = [
      {
        location: 'Arera Colony Central Park',
        fill: 42,
        status: 'Active',
        latitude: 23.2332,
        longitude: 77.4349,
        city: 'Bhopal',
        zone: 'Arera Colony',
        wasteTypes: wasteTypes.slice(0, 3).map(wt => wt._id),
        capacity: 120
      },
      {
        location: 'BHEL Township Main Road',
        fill: 73,
        status: 'Needs Pickup',
        latitude: 23.2547,
        longitude: 77.4349,
        city: 'Bhopal',
        zone: 'BHEL',
        wasteTypes: wasteTypes.slice(1, 4).map(wt => wt._id),
        capacity: 100
      },
      {
        location: 'TT Nagar Market Area',
        fill: 28,
        status: 'Active',
        latitude: 23.2324,
        longitude: 77.4126,
        city: 'Bhopal',
        zone: 'TT Nagar',
        wasteTypes: wasteTypes.slice(0, 2).map(wt => wt._id),
        capacity: 80
      },
      {
        location: 'MP Nagar Commercial Hub',
        fill: 91,
        status: 'Critical',
        latitude: 23.2321,
        longitude: 77.4278,
        city: 'Bhopal',
        zone: 'MP Nagar',
        wasteTypes: wasteTypes.slice(2, 5).map(wt => wt._id),
        capacity: 150
      }
    ];

    await Bin.insertMany(initialBins);
    console.log('Initial Bhopal bin data seeded');
  }

  app.listen(port, () => {
    console.log(`Smart waste backend running at http://localhost:${port}`);
  });
};

initializeApp().catch(console.error);
