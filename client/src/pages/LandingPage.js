import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  Wind,
  Newspaper,
  Users,
  Calendar,
  Shield,
  Globe,
  TrendingUp,
  ArrowRight,
  Sun,
  Umbrella,
  Zap,
  MapPin,
  Coffee,
  AlertTriangle,
  Leaf
} from 'lucide-react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const DailyBriefing = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Attempt to geolocate and fetch data
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          // Parallel fetch for weather and pollution
          const [weatherRes, pollutionRes] = await Promise.all([
            axios.get('/api/weather/coords', { params: { lat: latitude, lon: longitude, units: 'metric' } }),
            axios.get('/api/pollution/coords', { params: { lat: latitude, lon: longitude } })
          ]);

          setData({
            weather: weatherRes.data,
            pollution: pollutionRes.data,
            city: weatherRes.data.current?.city || weatherRes.data.city?.name || "Unknown Location"
          });
        } catch (err) {
          console.error("Failed to fetch briefing data", err);
          setError("Could not retrieve local data.");
        } finally {
          setLoading(false);
        }
      }, () => {
        setError("Location access denied.");
        setLoading(false);
      });
    } else {
      setError("Geolocation not supported.");
      setLoading(false);
    }
  }, []);

  const getMood = () => {
    if (!data) return { text: "Loading...", icon: Sun, color: "text-gray-500" };

    const { weather, pollution } = data;
    const isRain = weather.current.description.includes("rain");
    const aqi = pollution.current.aqi;

    if (aqi > 150) return { text: "Stay Indoors (Poor Air)", icon: Shield, color: "text-red-500", bg: "bg-red-50" };
    if (isRain) return { text: "Umbrella Needed", icon: Umbrella, color: "text-blue-500", bg: "bg-blue-50" };
    if (aqi < 50 && !isRain) return { text: "Great for Outdoors!", icon: Coffee, color: "text-green-500", bg: "bg-green-50" };

    return { text: "Moderate Conditions", icon: Cloud, color: "text-yellow-500", bg: "bg-yellow-50" };
  };

  const getRandomEcoTip = () => {
    const tips = [
      "Using public transport today saves ~2kg of CO2.",
      "Unplug electronics when not in use to reduce 'vampire power'.",
      "Eat a plant-based meal today to save 1000 gallons of water.",
      "Switch to LED bulbs to use 75% less energy.",
      "Carry a reusable bottle to save plastic waste."
    ];
    // Simple pseudo-random based on date to keep it consistent for the day
    const index = new Date().getDate() % tips.length;
    return tips[index];
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto -mt-20 relative z-20 px-4 mb-20">
      <div className="bg-white/80 backdrop-blur-md rounded-3xl p-8 shadow-xl border border-white/50 animate-pulse h-32 flex items-center justify-center">
        <span className="text-gray-500">Locating you for daily briefing...</span>
      </div>
    </div>
  );

  if (error) return null; // Hide if permission denied or error

  const mood = getMood();

  return (
    <div className="max-w-4xl mx-auto -mt-24 relative z-20 px-4 mb-20">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white/90 backdrop-blur-md rounded-3xl p-6 md:p-8 shadow-2xl border border-white/50"
      >
        <div className="flex items-center gap-2 mb-6">
          <MapPin className="text-indigo-500" size={20} />
          <span className="text-sm font-semibold text-indigo-900 uppercase tracking-wider">
            Daily Briefing • {data.city}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-gray-100">
          {/* Mood Section */}
          <div className="flex flex-col items-center text-center p-2">
            <span className="text-xs font-bold text-gray-400 uppercase mb-2">Today's Mood</span>
            <div className={`p-4 rounded-2xl mb-3 ${mood.bg}`}>
              <mood.icon className={`w-8 h-8 ${mood.color}`} />
            </div>
            <h3 className="font-bold text-gray-900 text-lg">{mood.text}</h3>
            <p className="text-sm text-gray-500 mt-1">
              {Math.round(data.weather.current.temp)}°C & AQI {data.pollution.current.aqi}
            </p>
          </div>

          {/* Alerts Section (Mocked logic for demo) */}
          <div className="flex flex-col items-center text-center p-2 pt-6 md:pt-2">
            <span className="text-xs font-bold text-gray-400 uppercase mb-2">Active Alerts</span>
            {data.pollution.current.aqi > 100 ? (
              <>
                <div className="p-4 rounded-2xl mb-3 bg-orange-50">
                  <AlertTriangle className="w-8 h-8 text-orange-500" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg">Poor Air Quality</h3>
                <p className="text-sm text-gray-500 mt-1">Wear a mask outdoors.</p>
              </>
            ) : (
              <>
                <div className="p-4 rounded-2xl mb-3 bg-green-50">
                  <Shield className="w-8 h-8 text-green-500" />
                </div>
                <h3 className="font-bold text-gray-900 text-lg">No Critical Alerts</h3>
                <p className="text-sm text-gray-500 mt-1">Conditions are stable.</p>
              </>
            )}
          </div>

          {/* Eco Tip Section */}
          <div className="flex flex-col items-center text-center p-2 pt-6 md:pt-2">
            <span className="text-xs font-bold text-gray-400 uppercase mb-2">Eco Tip of the Day</span>
            <div className="p-4 rounded-2xl mb-3 bg-teal-50">
              <Leaf className="w-8 h-8 text-teal-600" />
            </div>
            <p className="text-gray-700 text-sm font-medium italic">"{getRandomEcoTip()}"</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const LandingPage = () => {
  const { t } = useTranslation();
  const features = [
    {
      icon: Cloud,
      title: t('landing.weatherForecasting'),
      description: t('landing.weatherForecastingDesc'),
      color: 'from-blue-400 to-cyan-500'
    },
    {
      icon: Wind,
      title: t('landing.airQualityMonitoring'),
      description: t('landing.airQualityMonitoringDesc'),
      color: 'from-orange-400 to-red-500'
    },
    {
      icon: Newspaper,
      title: t('landing.newsAndAlerts'),
      description: t('landing.newsAndAlertsDesc'),
      color: 'from-red-400 to-pink-500'
    },
    {
      icon: Users,
      title: t('landing.communityChat'),
      description: t('landing.communityChatDesc'),
      color: 'from-green-400 to-emerald-500'
    },
    {
      icon: Calendar,
      title: t('landing.socialEvents'),
      description: t('landing.socialEventsDesc'),
      color: 'from-purple-400 to-indigo-500'
    },
    {
      icon: Shield,
      title: t('landing.fakeNews'),
      description: t('landing.fakeNewsDesc'),
      color: 'from-yellow-400 to-orange-500'
    }
  ];

  const stats = [
    { number: '10K+', label: t('landing.statsActiveUsers') },
    { number: '50+', label: t('landing.statsCitiesCovered') },
    { number: '99.9%', label: t('landing.statsAccuracyRate') },
    { number: '24/7', label: t('landing.statsMonitoring') }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pb-32">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
          <div className="absolute inset-0 bg-black opacity-20"></div>
          <div className="absolute inset-0">
            <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
            <div className="absolute top-40 right-20 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
            <div className="absolute bottom-20 left-40 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 text-center text-white px-4 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl">
                <Shield className="w-10 h-10 text-white" />
              </div>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              EnviroVision
            </h1>

            <p className="text-xl md:text-2xl mb-8 text-gray-300 max-w-3xl mx-auto">{t('landing.heroTagline')}</p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/weather">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl font-bold text-lg shadow-lg hover:shadow-blue-500/50 transition-all flex items-center justify-center gap-2"
                >
                  <Globe className="w-5 h-5" />
                  {t('landing.exploreMap')}
                </motion.button>
              </Link>
              <Link to="/auth">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 bg-white/10 backdrop-blur-md rounded-xl font-bold text-lg border border-white/20 hover:bg-white/20 transition-all flex items-center justify-center gap-2"
                >
                  <Users className="w-5 h-5" />
                  {t('landing.joinCommunity')}
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Daily Briefing (New Feature) */}
      <DailyBriefing />

      {/* Features Grid */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">{t('landing.featuresTitle')}</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {t('landing.featuresSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-100"
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 shadow-lg`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed mb-6">{feature.description}</p>
                <div className="flex items-center text-blue-600 font-semibold cursor-pointer group">
                  {t('landing.learnMore')}
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="text-center"
              >
                <div className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-gray-900 to-blue-900 text-white relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>
        </div>

        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">{t('landing.readyToStart')}</h2>
          <p className="text-xl text-blue-100 mb-10">
            {t('landing.joinThousands')}
          </p>
          <Link to="/auth">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-10 py-5 bg-white text-blue-900 rounded-xl font-bold text-xl shadow-2xl hover:bg-blue-50 transition-colors"
            >
              {t('landing.getStartedNow')}
            </motion.button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
