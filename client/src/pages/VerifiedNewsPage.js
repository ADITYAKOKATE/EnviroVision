import React, { useState, useEffect } from 'react';
import axios from 'axios';
import NewsCard from '../components/NewsCard';
import { Newspaper, AlertTriangle, CloudRain, TrendingUp } from 'lucide-react';

const VerifiedNewsPage = () => {
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [category, setCategory] = useState('trending');
    const [location, setLocation] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const categories = [
        { id: 'trending', label: 'Trending', icon: TrendingUp, color: 'text-purple-600' },
        { id: 'hazards', label: 'Hazards & Disasters', icon: AlertTriangle, color: 'text-red-600' },
        { id: 'climate', label: 'Climate Change', icon: CloudRain, color: 'text-blue-600' },
    ];

    useEffect(() => {
        const fetchNews = async () => {
            setLoading(true);
            setError(null);
            try {
                let url = `http://localhost:5000/api/news?category=${category}`;
                if (location) {
                    url = `http://localhost:5000/api/news/local?city=${encodeURIComponent(location)}`;
                }

                const response = await axios.get(url);
                setNews(Array.isArray(response.data) ? response.data : []);
            } catch (err) {
                console.error('Error fetching news:', err);
                setError('Failed to fetch news. Please try again later.');
            } finally {
                setLoading(false);
            }
        };

        fetchNews();
    }, [category, location]);

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            setLocation(searchQuery.trim());
        }
    };

    const clearSearch = () => {
        setLocation('');
        setSearchQuery('');
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white sm:text-5xl sm:tracking-tight lg:text-6xl flex items-center justify-center gap-4">
                        <Newspaper className="w-12 h-12 text-blue-600" />
                        Verify News
                    </h1>
                    <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500 dark:text-gray-400">
                        Real-time updates on environmental conditions, hazards, and climate news from verified sources.
                    </p>
                </div>

                {/* Search Bar */}
                <div className="max-w-md mx-auto mb-8">
                    <form onSubmit={handleSearch} className="relative flex items-center">
                        <input
                            type="text"
                            placeholder="Filter by city (e.g., Mumbai)"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full px-4 py-3 rounded-full border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                        />
                        {location && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                className="absolute right-12 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                            >
                                ✕
                            </button>
                        )}
                        <button
                            type="submit"
                            className="absolute right-2 bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors"
                        >
                            <TrendingUp size={20} />
                        </button>
                    </form>
                    {location && (
                        <div className="text-center mt-2">
                            <span className="text-sm text-gray-500">Showing results for: <span className="font-bold text-gray-900 dark:text-white">{location}</span></span>
                            <button onClick={clearSearch} className="ml-2 text-xs text-blue-500 hover:underline">Clear filter</button>
                        </div>
                    )}
                </div>

                {/* Category Tabs (Disabled/Hidden when location active? or just show as alternative) */}
                {!location && (
                    <div className="flex flex-wrap justify-center gap-4 mb-12">
                        {categories.map((cat) => {
                            const Icon = cat.icon;
                            return (
                                <button
                                    key={cat.id}
                                    onClick={() => setCategory(cat.id)}
                                    className={`px-6 py-3 rounded-full text-lg font-medium transition-all duration-200 flex items-center gap-2 border-2
                      ${category === cat.id
                                            ? 'bg-white border-blue-600 text-blue-600 shadow-lg scale-105'
                                            : 'bg-white border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-200'
                                        }`}
                                >
                                    <Icon className={`w-5 h-5 ${category === cat.id ? 'text-blue-600' : cat.color}`} />
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Content */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div key={n} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 h-96 animate-pulse">
                                <div className="h-48 bg-gray-200 dark:bg-gray-700 w-full"></div>
                                <div className="p-6">
                                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
                                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-full mb-3"></div>
                                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-6"></div>
                                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2"></div>
                                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="text-center py-12">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-6">
                            <AlertTriangle className="w-8 h-8 text-red-600" />
                        </div>
                        <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">Oops! Something went wrong</h3>
                        <p className="text-gray-500 dark:text-gray-400">{error}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Try Again
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {Array.isArray(news) && news.map((item, index) => (
                            <NewsCard key={index} news={item} />
                        ))}
                    </div>
                )}

                {!loading && !error && news.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        {location
                            ? `No local news found for "${location}". Try a major city or clear the filter.`
                            : 'No news found for this category.'}
                    </div>
                )}
            </div>
        </div>
    );
};

export default VerifiedNewsPage;
