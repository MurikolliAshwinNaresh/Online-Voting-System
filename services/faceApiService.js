// W:\Capstone\project\services\faceApiService.js
// --- NEW VERSION USING WASM (NO C++) ---

const faceapi = require('@vladmandic/face-api');
const tf = require('@tensorflow/tfjs-core');
const wasmBackend = require('@tensorflow/tfjs-backend-wasm');
const path = require('path');
const { promises: fs } = require('fs'); // Use fs promises

class FaceApiService {
  constructor() {
    this.isInitialized = false;
    this.modelsPath = path.join(__dirname, '../models/face');
  }

  async initialize() {
    if (this.isInitialized) return;
    try {
      console.log('🤖 Initializing Face-API.js with WASM backend...');

      // Set the backend to WASM
      await tf.setBackend('wasm');
      await tf.ready();
      
      console.log('✅ TensorFlow.js WASM backend loaded');

      // Load models from disk
      await faceapi.nets.ssdMobilenetv1.loadFromDisk(this.modelsPath);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(this.modelsPath);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(this.modelsPath);
      
      this.isInitialized = true;
      console.log('✅ Face-API.js models loaded successfully (WASM)');
    } catch (error) {
      console.error('❌ Face-API.js WASM initialization failed:', error.message);
      process.exit(1);
    }
  }

  async getFaceDescriptor(base64Image) {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    try {
      // Remove data URL prefix and create buffer
      const imageData = base64Image.replace(/^data:image\/(jpeg|png);base64,/, '');
      const buffer = Buffer.from(imageData, 'base64');
      
      // Decode the image buffer into a tensor
      const tensor = tf.node.decodeImage(buffer, 3);
      
      // Detect face and get descriptor
      const detection = await faceapi
        .detectSingleFace(tensor)
        .withFaceLandmarks()
        .withFaceDescriptor();
      
      // Clean up tensor memory
      tensor.dispose();
      
      if (!detection) {
        throw new Error('No face detected in the image');
      }
      // Return the 128-point face descriptor
      return Array.from(detection.descriptor);
    } catch (error) {
      console.error('Face descriptor generation failed:', error);
      throw new Error('No face detected. Please try again.');
    }
  }

  async compareFaceDescriptors(descriptor1, descriptor2, threshold = 0.6) {
    try {
      const desc1 = new Float32Array(descriptor1);
      const desc2 = new Float32Array(descriptor2);
      
      // Calculate Euclidean distance
      const distance = faceapi.euclideanDistance(desc1, desc2);
      const isMatch = distance < threshold;
      const confidence = (1 - distance) * 100;
      
      return {
        match: isMatch,
        confidence: Math.round(confidence),
        distance: distance
      };
    } catch (error) {
      console.error('Face comparison error:', error.message);
      throw new Error('Failed to compare face descriptors: ' + error.message);
    }
  }
}

// Export a single instance
module.exports = new FaceApiService();