// W:\Capstone\project\frontend\src\hooks\useFaceApi.js
// --- THIS VERSION INCLUDES YOUR DIAGNOSTIC TEST ---

import { useState, useEffect } from 'react';
import * as faceapi from '@vladmandic/face-api';

const useFaceApi = () => {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true);
        setError(null);

        console.log('Loading face-api.js models...');

        const MODEL_URL = '/models/face';

        // --- START: YOUR DIAGNOSTIC TEST ---
        try {
          console.log('--- DIAGNOSTIC TEST START ---');
          const testUrl = '/models/face/ssd_mobilenetv1_model-weights_manifest.json';
          console.log('Attempting to fetch test file:', testUrl);

          const response = await fetch(testUrl);

          console.log('Model file status:', response.status, response.statusText);

          if (!response.ok) {
            const responseText = await response.text();
            console.error('Test fetch FAILED. Server responded with:', responseText);
          } else {
            console.log('Test fetch SUCCEEDED. Server found the file.');
          }
          console.log('--- DIAGNOSTIC TEST END ---');
        } catch (err) {
          console.error('Diagnostic test fetch error:', err);
        }
        // --- END: YOUR DIAGNOSTIC TEST ---

        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);

        console.log('Face-api.js models loaded successfully');
        setIsReady(true);
      } catch (err) {
        console.error('Failed to load face-api.js models:', err);
        setError('Failed to load face recognition models.');
      } finally {
        setIsLoading(false);
      }
    };

    loadModels();
  }, []);

  const getDescriptor = async (imageElement) => {
    if (!isReady) {
      throw new Error('Face API not ready');
    }

    try {
      console.log('Detecting face and generating descriptor...');

      const detection = await faceapi
        .detectSingleFace(imageElement)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        throw new Error('No face detected in the image');
      }

      const descriptor = Array.from(detection.descriptor);
      console.log('Face descriptor generated successfully, length:', descriptor.length);

      return descriptor;
    } catch (err) {
      console.error('Face descriptor generation failed:', err);
      throw err;
    }
  };

  return {
    isReady,
    isLoading,
    error,
    getDescriptor
  };
};

export default useFaceApi;