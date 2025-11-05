// W:\Capstone\project\frontend\src\services\digilockerApi.js
// --- NEW VERSION ---
import api from './api';

// Verify Digilocker credentials
export const verifyDigilocker = async (digilockerData) => {
  try {
    const response = await api.post('/auth/digilocker/verify', digilockerData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Digilocker verification failed');
  }
};

// Verify face (registration or verification)
export const verifyFace = async (faceImage, isRegistration = false) => {
  try {
    console.log(`Making face ${isRegistration ? 'registration' : 'verification'} API call`);
    const response = await api.post('/auth/face/verify', {
      faceImage,
      isRegistration
      // We are NO LONGER sending a descriptor
    });
    console.log('Face API response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Face API error:', error);
    throw new Error(error.response?.data?.message || 'Face verification failed');
  }
};

// Get verification status
export const getVerificationStatus = async () => {
  try {
    const response = await api.get('/auth/profile');
    return {
      digilockerVerified: response.data.data.user.digilockerVerified || false,
      faceVerified: response.data.data.user.faceVerified || false
    };
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to get verification status');
  }
};

// Digilocker API service object
const digilockerApi = {
  verifyDigilocker,
  verifyFace,
  getVerificationStatus
};

export default digilockerApi;