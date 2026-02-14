
/**
 * Maps a specific city/town to a broader Metropolitan Region.
 * Used for grouping users in Community Chat (e.g., Panvel -> Mumbai MMR).
 */
const regionMap = {
    // Mumbai Metropolitan Region (MMR)
    "mumbai": "Mumbai MMR",
    "thane": "Mumbai MMR",
    "navi mumbai": "Mumbai MMR",
    "panvel": "Mumbai MMR",
    "khargar": "Mumbai MMR",
    "kharghar": "Mumbai MMR",
    "seawoods": "Mumbai MMR",
    "belapur": "Mumbai MMR",
    "cbd belapur": "Mumbai MMR",
    "vashi": "Mumbai MMR",
    "airoli": "Mumbai MMR",
    "ghansoli": "Mumbai MMR",
    "kopar khairane": "Mumbai MMR",
    "turbhe": "Mumbai MMR",
    "sanpada": "Mumbai MMR",
    "juinagar": "Mumbai MMR",
    "nerul": "Mumbai MMR",
    "kalyan": "Mumbai MMR",
    "dombivli": "Mumbai MMR",
    "vasai": "Mumbai MMR",
    "virar": "Mumbai MMR",
    "bhiwandi": "Mumbai MMR",
    "ulhasnagar": "Mumbai MMR",
    "mira-bhayandar": "Mumbai MMR",
    "karjat": "Mumbai MMR",
    "badlapur": "Mumbai MMR",
    "ambarnath": "Mumbai MMR",

    // Delhi National Capital Region (NCR)
    "delhi": "Delhi NCR",
    "new delhi": "Delhi NCR",
    "nct of delhi": "Delhi NCR",
    "gurgaon": "Delhi NCR",
    "gurugram": "Delhi NCR",
    "noida": "Delhi NCR",
    "ghaziabad": "Delhi NCR",
    "faridabad": "Delhi NCR",
    "meerut": "Delhi NCR",
    "sonipat": "Delhi NCR",

    // Pune Region
    "pune": "Pune Region",
    "pimpri-chinchwad": "Pune Region",
    "impri": "Pune Region",
    "chinchwad": "Pune Region",

    // Bangalore
    "bangalore": "Bengaluru Tech Region",
    "bengaluru": "Bengaluru Tech Region",
    "whitefield": "Bengaluru Tech Region",
    "electronic city": "Bengaluru Tech Region",

    // Hyderabad
    "hyderabad": "Hyderabad Region",
    "secunderabad": "Hyderabad Region",
    "cyberabad": "Hyderabad Region",

    // Chennai
    "chennai": "Chennai Region",
    "kanchipuram": "Chennai Region",
    "thiruvallur": "Chennai Region"
};

/**
 * Returns the broader region for a given city.
 * Defaults to the city name itself if no region mapping exists.
 */
function getRegionForCity(city) {
    if (!city) return "Unknown Region";
    const lower = city.toLowerCase().trim();
    return regionMap[lower] || city; // Default to city if not in map
}

module.exports = { getRegionForCity };
