const axios = require('axios');

class DigilockerService {
  constructor() {
    this.apiUrl = process.env.DIGILOCKER_API_URL || 'https://api.digitallocker.gov.in';
    this.apiKey = process.env.DIGILOCKER_API_KEY;
  }

  async verifyToken(digilockerToken, aadhaarNumber) {
    if (!this.apiKey) {
      console.warn('⚠️ DIGILOCKER_API_KEY not configured, using development mode');
      
      // Development fallback - basic validation
      if (process.env.NODE_ENV === 'development') {
        return this.developmentFallback(digilockerToken, aadhaarNumber);
      }
      
      throw new Error('Digilocker API key not configured');
    }

    try {
      console.log('🏛️ Verifying Digilocker token...');
      
      const response = await axios.post(`${this.apiUrl}/api/v1/verify`, {
        token: digilockerToken,
        aadhaar: aadhaarNumber
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 15000 // 15 second timeout
      });

      // Check if verification was successful
      const isVerified = response.data && response.data.verified === true;
      
      if (isVerified) {
        console.log('✅ Digilocker verification successful');
        return {
          verified: true,
          data: response.data
        };
      } else {
        console.log('❌ Digilocker verification failed');
        return {
          verified: false,
          error: response.data?.message || 'Verification failed'
        };
      }

    } catch (error) {
      console.error('Digilocker API error:', error.message);
      
      if (error.response) {
        // API responded with error status
        const status = error.response.status;
        const message = error.response.data?.message || 'Verification failed';
        
        if (status === 401) {
          throw new Error('Invalid API key or unauthorized access');
        } else if (status === 400) {
          throw new Error('Invalid token or Aadhaar number format');
        } else if (status === 404) {
          throw new Error('Verification service not found');
        } else if (status === 429) {
          throw new Error('Too many requests. Please try again later');
        } else {
          throw new Error(`Verification failed: ${message}`);
        }
      } else if (error.code === 'ECONNABORTED') {
        throw new Error('Verification request timed out. Please try again');
      } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        throw new Error('Unable to connect to Digilocker service');
      } else {
        throw new Error('Digilocker verification service unavailable');
      }
    }
  }

  developmentFallback(digilockerToken, aadhaarNumber) {
    console.log('🔧 Using Digilocker development fallback');
    
    // Basic validation for development
    const isValidToken = digilockerToken && digilockerToken.length >= 10;
    const isValidAadhaar = aadhaarNumber && /^\d{12}$/.test(aadhaarNumber);
    
    if (!isValidToken) {
      return {
        verified: false,
        error: 'Invalid token format'
      };
    }
    
    if (!isValidAadhaar) {
      return {
        verified: false,
        error: 'Invalid Aadhaar number format'
      };
    }
    
    // Simulate successful verification in development
    return {
      verified: true,
      data: {
        message: 'Development mode verification successful',
        aadhaar: aadhaarNumber,
        verified: true
      }
    };
  }

  async getDocumentDetails(digilockerToken, documentId) {
    if (!this.apiKey) {
      throw new Error('Digilocker API key not configured');
    }

    try {
      const response = await axios.get(`${this.apiUrl}/api/v1/document/${documentId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'X-Digilocker-Token': digilockerToken,
          'Accept': 'application/json'
        },
        timeout: 10000
      });

      return response.data;
    } catch (error) {
      console.error('Document fetch error:', error.message);
      throw new Error('Failed to fetch document details');
    }
  }
}

module.exports = new DigilockerService();