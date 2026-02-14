# EnviroVision Platform 🌍🛰️

> **Satellite-Powered Environmental Intelligence**
> *Monitoring Our World, Protecting Our Future.*

![EnviroVision Banner](https://via.placeholder.com/1200x400?text=EnviroVision+Platform)

[![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=flat-square&logo=react)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?style=flat-square&logo=node.js)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/ML-Python-3776AB?style=flat-square&logo=python)](https://www.python.org/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?style=flat-square&logo=mongodb)](https://www.mongodb.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

## 📖 Overview

**EnviroVision** is a comprehensive environmental monitoring platform that leverages satellite data and machine learning to provide real-time insights into air quality, weather patterns, and environmental hazards. By combining ground station data with satellite imagery analysis, we offer a unique hybrid approach to environmental intelligence.

Whether you're a researcher, an eco-conscious citizen, or a local authority, EnviroVision empowers you with the data needed to make informed decisions for a sustainable future.

## ✨ Key Features

### 🌪️ Unified Pollution Monitoring
Our **Hybrid Persistence Model** sets us apart. We don't just rely on sparse ground stations.
- **Real-Time Data**: Integrates live feeds from CPCB (Central Pollution Control Board).
- **Satellite Fallback**: Uses NASA MODIS/VIIRS satellite data when ground stations are offline or unavailable.
- **Smart Predictions**: Custom ML algorithms fill gaps to ensure 24/7 coverage.

### 🗺️ Interactive Environmental Maps
Visualize the data that matters.
- **Heatmaps**: See pollution hotspots and weather trends instantly.
- **Layer Control**: Toggle between air quality, temperature, wind, and hazard layers.
- **Global Coverage**: Zoom in to your city or view the entire globe.

### 🤝 Community & Events
Connect with fellow eco-warriors.
- **Event Organization**: Host or join clean-up drives, tree-planting sessions, and workshops.
- **Community Forum**: Discuss environmental issues and share solutions.
- **Impact Tracking**: See the difference your community is making.

### 📰 Verified News Feed
Stay informed without the noise.
- **Curated Content**: AI-filtered news focused on environmental topics.
- **Fact-Checking**: Integrated verification system to flag misinformation.

### ⚠️ Hazard Reporting
Be the eyes on the ground.
- **Report Incidents**: User-submitted reports for fires, floods, or illegal dumping.
- **Verification**: Community-driven validation system to ensure accuracy.

---

## 🛠️ Technology Stack

| Component | Technologies |
|-----------|--------------|
| **Frontend** | React 18, TailwindCSS, Framer Motion, Leaflet Maps, Sheet.ui |
| **Backend** | Node.js, Express, Socket.io, JWT Auth, Mongoose |
| **Data/ML** | Python, FastAPI, XGBoost, Scikit-learn, Pandas, NumPy |
| **Database** | MongoDB Atlas |
| **APIs** | OpenWeatherMap, NASA EarthData, NewsAPI |

---

## 🚀 Getting Started

Follow these instructions to get a copy of the project up and running on your local machine.

### Prerequisites

Ensure you have the following installed:
- **Node.js** (v16+)
- **Python** (v3.8+)
- **MongoDB** (running locally or a cloud URL)

### Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/yourusername/envirovision-platform.git
    cd envirovision-platform
    ```

2.  **Install Dependencies (All-in-One)**
    We have a handy script to install dependencies for Client, Server, and ML Service automatically.
    ```bash
    npm run install-all
    ```

    *Alternatively, install manually:*
    ```bash
    # Server
    cd server && npm install
    # Client
    cd ../client && npm install
    # ML Service
    cd ../ml-service && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt
    ```

3.  **Environment Configuration**
    Create `.env` files in each service directory:

    **`server/.env`**
    ```env
    PORT=5000
    MONGO_URI=your_mongodb_connection_string
    JWT_SECRET=your_jwt_secret
    OPENWEATHER_API_KEY=your_key
    ML_SERVICE_URL=http://localhost:8000
    ```

    **`ml-service/.env`**
    ```env
    NASA_API_KEY=your_nasa_key
    ```

### Running the Application

To start the entire platform (Client, Server, and ML Service) simultaneously:

```bash
npm start
```

Access the application at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **ML Documentation**: http://localhost:8000/docs

---

## 📚 API Overview

The platform exposes several key endpoints:

- **`GET /api/pollution`**: Get unified air quality data (hybrid model).
- **`GET /api/news`**: Fetch verified environmental news.
- **`POST /api/hazards`**: Submit a new hazard report.
- **`POST /predict/pollution/unified`** (ML Service): Direct access to the prediction model.

---

## 🤝 Contributing

Contributions make the open-source community an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">
  <p>Built with ❤️ for the Planet</p>
</div>
