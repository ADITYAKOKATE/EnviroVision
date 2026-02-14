import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      common: {
        appName: 'EnviroVision',
        environmentalIntelligence: 'Environmental Intelligence',
        alerts: 'Alerts',
        close: 'Close',
        dismiss: 'Dismiss',
        noAlerts: 'No alerts yet',
        newNotifications: 'New notifications',
        liveUpdates: 'Live Updates',
        realtimeData: 'Real-time data',
        guest: 'Guest',
        browsingAsGuest: 'Browsing as guest',
        login: 'Log in',
        signup: 'Sign up',
        profile: 'Profile',
        logout: 'Logout',
        useMyLocation: 'Use My Location',
        myLocation: 'My Location',
        loading: 'Loading...',
        page: 'Page',
        prev: 'Prev',
        next: 'Next'
      },
      nav: {
        home: 'Home',
        weather: 'Weather',
        airQuality: 'Air Quality',
        maps: 'Maps',
        newsAlerts: 'News & Alerts',
        community: 'Community',
        events: 'Events',
        management: 'Management'
      },
      landing: {
        heroTagline: 'Your comprehensive environmental intelligence platform for weather forecasting, air quality monitoring, news alerts, and community engagement.',
        getStarted: 'Get Started',
        learnMore: 'Learn More',
        statsActiveUsers: 'Active Users',
        statsCitiesCovered: 'Cities Covered',
        statsAccuracyRate: 'Accuracy Rate',
        statsMonitoring: 'Monitoring',
        featuresTitle: 'Comprehensive Environmental Intelligence',
        featuresDesc: 'Our platform combines cutting-edge technology with environmental expertise to provide you with accurate, real-time environmental data and insights.',
        weatherForecasting: 'Weather Forecasting',
        weatherForecastingDesc: 'Accurate weather predictions with detailed forecasts for your location',
        airQualityMonitoring: 'Air Quality Monitoring',
        airQualityMonitoringDesc: 'Real-time air pollution data and health recommendations',
        newsAndAlerts: 'News & Alerts',
        newsAndAlertsDesc: 'Stay informed with environmental news and emergency alerts',
        communityChat: 'Community Chat',
        communityChatDesc: 'Connect with like-minded individuals and share insights',
        socialEvents: 'Social Events',
        socialEventsDesc: 'Discover and participate in environmental events',
        fakeNews: 'Fake News Detection',
        fakeNewsDesc: 'AI-powered verification of environmental news accuracy',
        ctaTitle: 'Ready to Make a Difference?',
        ctaDesc: 'Join thousands of users who are already making informed decisions about their environment with EnviroVision.',
        ctaStartTrial: 'Start Free Trial',
        ctaContactSales: 'Contact Sales',
        footerEmpower: 'Empowering environmental awareness through technology.',
        footerFeatures: 'Features',
        footerCompany: 'Company',
        footerConnect: 'Connect',
        aboutUs: 'About Us',
        contact: 'Contact',
        privacy: 'Privacy Policy',
        terms: 'Terms of Service',
        rights: 'All rights reserved.',
        exploreMap: 'Explore Map',
        joinCommunity: 'Join Community',
        featuresSubtitle: 'Our platform combines cutting-edge technology with environmental expertise to provide you with accurate, real-time environmental data and insights.',
        readyToStart: 'Ready to Start?',
        joinThousands: 'Join thousands of users who are already making informed decisions about their environment.',
        getStartedNow: 'Get Started Now'
      },
      auth: {
        welcomeBack: 'Welcome back',
        loginOrGuest: 'Log in or continue as guest',
        email: 'Email',
        password: 'Password',
        loggingIn: 'Logging in…',
        logIn: 'Log In',
        continueAsGuest: 'Continue as Guest',
        dontHaveAccount: "Don't have an account?",
        signUp: 'Sign Up',
        createAccount: 'Create your account',
        joinApp: 'Join EnviroVision',
        fullName: 'Full name',
        phoneNumber: 'Phone number',
        creating: 'Creating…',
        alreadyHave: 'Already have an account?',
        logInLink: 'Log In'
      },
      weather: {
        placeholderSearch: 'Search city or region...',
        search: 'Search',
        searching: 'Searching...',
        geolocationNotSupported: 'Geolocation not supported',
        permissionDenied: 'Permission denied for location',
        localTime: 'Local time',
        feels: 'Feels',
        pressure: 'Pressure',
        humidity: 'Humidity',
        wind: 'Wind',
        clouds: 'Clouds',
        visibility: 'Visibility',
        sunrise: 'Sunrise',
        sunset: 'Sunset',
        forecast5d: '5-Day Temperature Forecast',
        latestWeatherNews: 'Latest Weather News (Rain & Storms)',
        loadingNews: 'Loading news…',
        noItems: 'No recent items found.',
        startSearch: 'Start by searching for a city or use your location!'
      },
      pollution: {
        placeholderSearch: 'Search city / area / village / state...',
        latestNews: 'Latest Air Quality & Pollution News',
        next24: 'Next 24 hours - PM2.5 and PM10',
        mapTitle: 'Map:',
        searchCity: 'Search a city or use your location to view real-time air quality.'
      },
      news: {
        header: 'Global Environmental News',
        subheader: 'Real-time weather, floods, disasters, and hazard activity',
        searchKeywords: 'Search keywords',
        exampleKeyword: 'e.g. landslide warning',
        location: 'Location',
        timeframe: 'Timeframe',
        applyFilters: 'Apply Filters',
        rain: 'Rain', flood: 'Flood', storm: 'Storm', cyclone: 'Cyclone', wildfire: 'Wildfire', earthquake: 'Earthquake', heatwave: 'Heatwave',
        highPriority: 'High Priority'
      },
      community: {
        title: 'Community',
        subtitle: 'Posts, global chat, and local groups',
        feed: 'Feed',
        globalChat: 'Global Chat',
        localChat: 'Local Chat',
        sharePlaceholder: 'Share news, updates, or tips...',
        optionalImageUrl: 'Optional image URL',
        post: 'Post',
        global: 'Global',
        city: 'City',
        enterCity: 'Enter city',
        attach: 'Attach',
        messageEveryone: 'Message everyone...',
        messageCity: 'Message your city...',
        sending: 'Sending...',
        send: 'Send',
        admin: 'Admin',
        unknown: 'Unknown',
        comments: 'comments'
      },
      events: {
        title: 'Social Events',
        subtitle: 'Environmental events and meetups',
        upcomingEvents: 'Upcoming Events',
        discoverEvents: 'Discover environmental events',
        localMeetups: 'Local Meetups',
        connectLocals: 'Connect with local communities',
        createEvents: 'Create Events',
        organizeOwn: 'Organize your own events',
        comingSoon: 'Events Platform Coming Soon',
        comingSoonDesc: "We're developing a comprehensive events platform where you can discover, create, and participate in environmental events and sustainability initiatives."
      },
      maps: {
        title: 'Maps',
        subtitle: 'Interactive weather and air quality layers',
        searchPlaceholder: 'Search city or region...',
        searching: 'Searching…',
        temperature: 'Temperature',
        rainfall: 'Rainfall',
        snowfall: 'Snowfall',
        wind: 'Wind',
        airPollution: 'Air Pollution',
        smog: 'Smog',
        hazards: 'Hazards',
        insights: 'Insights',
        close: 'Close',
        advice: 'Advice',
        rainfallOutlook: 'Rainfall outlook (next 24h)',
        lowChanceRain: 'Low chance of rain',
        noSnowExpected: 'No snow expected',
        tempNext24: 'Temperature (next 24h)',
        windNext24: 'Wind (next 24h)',
        airQualityNext24: 'Air quality (next 24h)',
        smogNext24: 'Smog (PM2.5 next 24h)',
        nearbyHazards: 'Nearby Hazards',
        legend: {
          rainfall3h: 'Rainfall (next 3h)',
          good: 'Good', moderate: 'Moderate', veryPoor: 'Very Poor', trace: 'Trace', light: 'Light', heavy: 'Heavy', warm: 'Warm', hot: 'Hot', cold: 'Cold', mild: 'Mild'
        }
      },
      profile: {
        yourProfile: 'Your Profile',
        manageInfo: 'Manage your info and location',
        logOut: 'Log Out',
        browsingGuestBanner: 'You are browsing as Guest. Create an account to save preferences.',
        fullName: 'Full name',
        phone: 'Phone',
        city: 'City',
        country: 'Country',
        saveChanges: 'Save Changes',
        saving: 'Saving…',
        updated: 'Profile updated',
        failedUpdate: 'Failed to update'
      },
      management: {
        noAccess: 'You do not have access to Management.',
        dashboard: 'Management Dashboard',
        dashboardSub: 'Create alerts and posts, manage your content',
        postAlert: 'Post News Alert',
        title: 'Title',
        message: 'Message',
        severity: 'Severity',
        scope: 'Scope',
        info: 'Info',
        medium: 'Medium',
        high: 'High',
        global: 'Global',
        city: 'City',
        postAlertBtn: 'Post Alert',
        posting: 'Posting...',
        attachments: 'Attachments',
        postUpdate: 'Post Community/Global Update',
        publishPost: 'Publish Post',
        publishing: 'Publishing...',
        recentAlerts: 'Recent Alerts',
        recentPosts: 'Recent Posts',
        loading: 'Loading...',
        noAlertsYet: 'No alerts posted yet',
        noPostsYet: 'No posts published yet',
        deleteAlertConfirm: 'Are you sure you want to delete this alert?',
        deletePostConfirm: 'Are you sure you want to delete this post?',
        deletedAlert: 'Alert deleted successfully',
        deletedPost: 'Post deleted successfully'
      }
    }
  },
  hi: {
    translation: {
      common: { alerts: 'अलर्ट', close: 'बंद करें', dismiss: 'खारिज करें', login: 'लॉगिन', signup: 'साइन अप', profile: 'प्रोफाइल', logout: 'लॉगआउट', newNotifications: 'नई सूचनाएँ', liveUpdates: 'लाइव अपडेट', realtimeData: 'रीयल‑टाइम डेटा', guest: 'अतिथि', browsingAsGuest: 'अतिथि के रूप में ब्राउज़ कर रहे हैं', useMyLocation: 'मेरी लोकेशन', myLocation: 'मेरी लोकेशन', prev: 'पिछला', next: 'अगला' },
      nav: { home: 'होम', weather: 'मौसम', airQuality: 'वायु गुणवत्ता', maps: 'मैप्स', newsAlerts: 'समाचार व अलर्ट', community: 'समुदाय', events: 'इवेंट्स', management: 'प्रबंधन' },
      auth: { welcomeBack: 'दोबारा स्वागत है', loginOrGuest: 'लॉगिन करें या अतिथि के रूप में जारी रखें', email: 'ईमेल', password: 'पासवर्ड', loggingIn: 'लॉगिन हो रहा है…', logIn: 'लॉगिन', continueAsGuest: 'अतिथि के रूप में जारी रखें', createAccount: 'अपना खाता बनाएँ', joinApp: 'EnviroVision से जुड़ें', fullName: 'पूरा नाम', phoneNumber: 'फ़ोन नंबर', creating: 'बना रहे हैं…', signUp: 'साइन अप', alreadyHave: 'पहले से खाता है?', logInLink: 'लॉगिन' }
    }
  },
  mr: {
    translation: {
      common: { alerts: 'अलर्ट', close: 'बंद', dismiss: 'डिसमिस', login: 'लॉगिन', signup: 'साइन अप', profile: 'प्रोफाइल', logout: 'लॉगआउट', newNotifications: 'नवीन सूचना', liveUpdates: 'लाईव्ह अपडेट्स', realtimeData: 'रीयल‑टाईम डेटा', guest: 'पाहुणे', browsingAsGuest: 'पाहुणे म्हणून ब्राउझ करत आहात', useMyLocation: 'माझे स्थान', myLocation: 'माझे स्थान', prev: 'मागील', next: 'पुढील' },
      nav: { home: 'मुख्यपृष्ठ', weather: 'हवामान', airQuality: 'हवेची गुणवत्ता', maps: 'नकाशे', newsAlerts: 'बातम्या व अलर्ट', community: 'समुदाय', events: 'इव्हेंट्स', management: 'व्यवस्थापन' }
    }
  },
  bn: {
    translation: {
      common: { alerts: 'সতর্কতা', close: 'বন্ধ', dismiss: 'বাতিল', login: 'লগইন', signup: 'সাইন আপ', profile: 'প্রোফাইল', logout: 'লগআউট', newNotifications: 'নতুন নোটিফিকেশন', liveUpdates: 'লাইভ আপডেট', realtimeData: 'রিয়েল‑টাইম ডেটা', guest: 'অতিথি', browsingAsGuest: 'অতিথি হিসেবে ব্রাউজ করছেন', useMyLocation: 'আমার অবস্থান', myLocation: 'আমার অবস্থান', prev: 'আগে', next: 'পরের' },
      nav: { home: 'হোম', weather: 'আবহাওয়া', airQuality: 'বায়ুর মান', maps: 'মানচিত্র', newsAlerts: 'খবর ও সতর্কতা', community: 'কমিউনিটি', events: 'ইভেন্টস', management: 'ম্যানেজমেন্ট' }
    }
  },
  te: {
    translation: {
      common: { alerts: 'హెచ్చరికలు', close: 'మూసివేయి', dismiss: 'తొలగించు', login: 'లాగిన్', signup: 'సైన్ అప్', profile: 'ప్రొఫైల్', logout: 'లాగౌట్', newNotifications: 'కొత్త నోటిఫికేషన్లు', liveUpdates: 'లైవ్ అప్‌డేట్లు', realtimeData: 'రియల్‑టైమ్ డేటా', guest: 'అతిథి', browsingAsGuest: 'అతిథిగా బ్రౌజ్ చేస్తున్నారు', useMyLocation: 'నా లొకేషన్', myLocation: 'నా లొకేషన్', prev: 'మునుపటి', next: 'తర్వాత' },
      nav: { home: 'హోమ్', weather: 'వాతావరణం', airQuality: 'గాలి నాణ్యత', maps: 'మ్యాప్స్', newsAlerts: 'వార్తలు & అలర్ట్స్', community: 'కమ్యూనిటీ', events: 'ఈవెంట్స్', management: 'నిర్వహణ' }
    }
  },
  zh: {
    translation: {
      common: { alerts: '提醒', close: '关闭', dismiss: '忽略', login: '登录', signup: '注册', profile: '个人资料', logout: '退出', newNotifications: '新通知', liveUpdates: '实时更新', realtimeData: '实时数据', guest: '访客', browsingAsGuest: '以访客身份浏览', useMyLocation: '我的位置', myLocation: '我的位置', prev: '上一页', next: '下一页' },
      nav: { home: '首页', weather: '天气', airQuality: '空气质量', maps: '地图', newsAlerts: '新闻与预警', community: '社区', events: '活动', management: '管理' }
    }
  },
  fr: {
    translation: {
      common: { alerts: 'Alertes', close: 'Fermer', dismiss: 'Ignorer', login: 'Connexion', signup: 'Inscription', profile: 'Profil', logout: 'Déconnexion', newNotifications: 'Nouvelles notifications', liveUpdates: 'Mises à jour en direct', realtimeData: 'Données en temps réel', guest: 'Invité', browsingAsGuest: 'Navigation en invité', useMyLocation: 'Ma position', myLocation: 'Ma position', prev: 'Préc.', next: 'Suiv.' },
      nav: { home: 'Accueil', weather: 'Météo', airQuality: 'Qualité de l’air', maps: 'Cartes', newsAlerts: 'Actus & Alertes', community: 'Communauté', events: 'Événements', management: 'Admin' }
    }
  }
};

// NOTE: Non-English locales start empty to avoid bloating. You can progressively
// add keys. Missing keys will fall back to English.

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'hi', 'mr', 'bn', 'te', 'zh', 'fr'],
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag', 'cookie'],
      caches: ['localStorage']
    },
    interpolation: { escapeValue: false }
  });

export default i18n;


