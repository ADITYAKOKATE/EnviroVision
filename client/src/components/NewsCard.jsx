import React from 'react';
import { ExternalLink, Calendar } from 'lucide-react';

const NewsCard = ({ news }) => {
    const { title, link, isoDate, source, content } = news;

    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-gray-100 dark:border-gray-700 flex flex-col h-full">
            <div className="p-6 flex flex-col flex-grow">
                <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {source}
                    </span>
                    <span className="text-gray-500 text-sm flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        {formatDate(isoDate)}
                    </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    <a href={link} target="_blank" rel="noopener noreferrer">
                        {title}
                    </a>
                </h3>

                <p className="text-gray-600 dark:text-gray-300 mb-4 line-clamp-3 flex-grow text-sm">
                    {content}
                </p>

                <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                    <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors"
                    >
                        Read full article <ExternalLink className="w-4 h-4 ml-1" />
                    </a>
                </div>
            </div>
        </div>
    );
};

export default NewsCard;
