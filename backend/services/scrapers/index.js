/**
 * Job Scrapers Index
 * 
 * Central export for all platform-specific job scrapers.
 * Provides unified interface for the job aggregator.
 */

// Platform-specific scrapers
const linkedinScraper = require('./linkedinScraper');
const indeedScraper = require('./indeedScraper');
const internshalaScraper = require('./internshalaScraper');
const naukriScraper = require('./naukriScraper');
const globalScrapers = require('./globalScrapers');
const proxyManager = require('./proxyManager');
const freeJobApis = require('./freeJobApis');

// Re-export all scrapers
module.exports = {
    // LinkedIn
    scrapeLinkedInJobs: linkedinScraper.scrapeLinkedInJobs,
    fetchLinkedInRSS: linkedinScraper.fetchLinkedInRSS,
    generateLinkedInUrl: linkedinScraper.generateLinkedInUrl,
    fetchLinkedInViaAPI: proxyManager.fetchFromLinkedIn,
    
    // Indeed
    fetchIndeedRSS: indeedScraper.fetchIndeedRSS,
    fetchIndeedViaAPI: indeedScraper.fetchIndeedViaAPI,
    scrapeIndeed: indeedScraper.scrapeIndeed,
    generateIndeedUrl: indeedScraper.generateIndeedUrl,
    
    // Internshala
    fetchInternships: internshalaScraper.fetchInternships,
    fetchFresherJobs: internshalaScraper.fetchFresherJobs,
    generateInternshalaUrl: internshalaScraper.generateInternshalaUrl,
    
    // Naukri
    fetchNaukriRSS: naukriScraper.fetchNaukriRSS,
    scrapeNaukri: naukriScraper.scrapeNaukri,
    generateNaukriUrl: naukriScraper.generateNaukriUrl,
    
    // Global platforms
    fetchRemoteOKJobs: globalScrapers.fetchRemoteOKJobs,
    fetchWeWorkRemotelyJobs: globalScrapers.fetchWeWorkRemotelyJobs,
    fetchWellfoundJobs: globalScrapers.fetchWellfoundJobs,
    fetchGlassdoorJobs: globalScrapers.fetchGlassdoorJobs,
    
    // FREE JOB APIS (No paid subscription required)
    fetchFromAdzuna: freeJobApis.fetchFromAdzuna,
    fetchFromTheMuse: freeJobApis.fetchFromTheMuse,
    fetchFromArbeitnow: freeJobApis.fetchFromArbeitnow,
    fetchFromFindwork: freeJobApis.fetchFromFindwork,
    fetchFromAllFreeAPIs: freeJobApis.fetchFromAllFreeAPIs,
    ADZUNA_COUNTRIES: freeJobApis.ADZUNA_COUNTRIES,
    
    // Proxy manager
    proxyManager,
    
    // Constants
    LINKEDIN_DOMAINS: linkedinScraper.LINKEDIN_DOMAINS,
    INDEED_DOMAINS: indeedScraper.INDEED_DOMAINS
};
