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

// --- RENAMED from verifyFace ---
// This function is for *registering* a face and requires auth (token)
export const registerFace = async (faceImage, descriptorArray) => {
  try {
    console.log(`Making face registration API call`);
    
    const payload = {
      isRegistration: true,
      faceImage: faceImage,
      descriptorArray: descriptorArray
    };
    
    // Calls the new protected route
    const response = await api.post('/auth/face/register', payload);
    console.log('Face Register API response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Face Register API error:', error);
    throw new Error(error.response?.data?.message || 'Face registration failed');
  }
};

// --- NEW function for logging in ---
// This function is for *logging in* and is public
export const loginWithFace = async (email, descriptorArray) => {
  try {
    console.log(`Making face login API call for ${email}`);
    
    const payload = {
      isRegistration: false,
      email: email,
      descriptorArray: descriptorArray
    };
    
    // Calls the new public route
    const response = await api.post('/auth/face/login', payload);
    console.log('Face Login API response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Face Login API error:', error);
    throw new Error(error.response?.data?.message || 'Face login failed');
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
  registerFace,  // <-- UPDATED
  loginWithFace,   // <-- NEW
  getVerificationStatus
};

export default digilockerApi;