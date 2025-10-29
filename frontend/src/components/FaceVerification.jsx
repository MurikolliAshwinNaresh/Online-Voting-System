import React, { useState, useRef, useEffect } from 'react';
import digilockerApi from '../services/digilockerApi';

const FaceVerification = ({ onSuccess, onCancel, isRegistration = false }) => {
  const [loading, setLoading] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [error, setError] = useState('');
  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [step, setStep] = useState(1); // 1: Instructions, 2: Camera, 3: Preview, 4: Processing
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      // Cleanup camera stream on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setError('');
      setLoading(true);
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video to load
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setCameraActive(true);
          setStep(2);
          setLoading(false);
        };
      }
    } catch (err) {
      setError('Unable to access camera. Please ensure camera permissions are granted and try again.');
      console.error('Camera access error:', err);
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) {
      setError('Camera not ready. Please try again.');
      return;
    }

    try {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      // Draw the current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to base64 image
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      setCapturedImage(imageData);
      stopCamera();
      setStep(3);
    } catch (err) {
      setError('Failed to capture image. Please try again.');
      console.error('Image capture error:', err);
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setStep(1);
  };

  const handleVerification = async () => {
    if (!capturedImage) {
      setError('Please capture an image first');
      return;
    }

    setLoading(true);
    setStep(4);
    setError('');

    try {
      if (isRegistration) {
        setProcessingStep('Analyzing facial features...');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingStep('Creating face template...');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingStep('Registering face in database...');
        const result = await digilockerApi.verifyFace(capturedImage, true);
        
        setProcessingStep('Registration complete!');
        await new Promise(resolve => setTimeout(resolve, 500));
        
        onSuccess({
          ...result,
          message: 'Face registered successfully! You can now use face login.'
        });
      } else {
        setProcessingStep('Analyzing captured image...');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingStep('Comparing with registered face...');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingStep('Verifying identity...');
        const result = await digilockerApi.verifyFace(capturedImage, false);
        
        if (result.data?.verified) {
          setProcessingStep('Login successful!');
          await new Promise(resolve => setTimeout(resolve, 500));
          onSuccess(result);
        } else {
          throw new Error('Face verification failed. Please try again.');
        }
      }
    } catch (err) {
      setError(err.message);
      setStep(3); // Go back to preview step
    } finally {
      setLoading(false);
      setProcessingStep('');
    }
  };

  const handleCancel = () => {
    stopCamera();
    onCancel();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h2>👤 Face {isRegistration ? 'Registration' : 'Login'}</h2>
          <p>
            {isRegistration 
              ? 'Register your face for secure login access'
              : 'Login using your registered face'
            }
          </p>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {/* Step 1: Instructions */}
        {step === 1 && (
          <div>
            <div style={{ 
              background: '#f0f8ff', 
              padding: '24px', 
              borderRadius: '12px',
              marginBottom: '24px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📸</div>
              <h3 style={{ color: '#2b6cb0', marginBottom: '16px' }}>
                {isRegistration ? 'Face Registration Setup' : 'Face Login Verification'}
              </h3>
              <div style={{ color: '#4a5568', textAlign: 'left' }}>
                <p style={{ marginBottom: '12px' }}>
                  <strong>Please follow these steps:</strong>
                </p>
                <ul style={{ paddingLeft: '20px', lineHeight: '1.6' }}>
                  <li>Ensure you're in a well-lit area</li>
                  <li>Look directly at the camera</li>
                  <li>Remove glasses, masks, or hats if possible</li>
                  <li>Keep your face centered in the frame</li>
                  <li>Stay still when capturing your photo</li>
                </ul>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="modal-button secondary" onClick={handleCancel}>
                Cancel
              </button>
              <button 
                type="button" 
                className="modal-button primary" 
                onClick={startCamera}
                disabled={loading}
              >
                {loading ? (
                  <div className="button-loading">
                    <div className="button-spinner"></div>
                    Starting Camera...
                  </div>
                ) : (
                  '📷 Start Camera'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Camera View */}
        {step === 2 && cameraActive && (
          <div>
            <div style={{ 
              position: 'relative',
              marginBottom: '24px',
              textAlign: 'center',
              background: '#000',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  maxWidth: '500px',
                  height: 'auto',
                  display: 'block'
                }}
              />
              
              {/* Face outline guide */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '200px',
                height: '250px',
                border: '3px dashed rgba(255, 255, 255, 0.8)',
                borderRadius: '50%',
                pointerEvents: 'none'
              }}>
                <div style={{
                  position: 'absolute',
                  bottom: '-40px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  color: 'white',
                  background: 'rgba(0, 0, 0, 0.7)',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  whiteSpace: 'nowrap'
                }}>
                  Position your face here
                </div>
              </div>
            </div>

            <div style={{ 
              textAlign: 'center',
              marginBottom: '24px',
              color: '#4a5568'
            }}>
              <p>Position your face within the oval outline and click capture when ready</p>
            </div>

            <div className="modal-actions">
              <button type="button" className="modal-button secondary" onClick={handleCancel}>
                Cancel
              </button>
              <button 
                type="button" 
                className="modal-button primary" 
                onClick={captureImage}
                style={{
                  background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)'
                }}
              >
                📸 Capture Photo
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Image Preview */}
        {step === 3 && capturedImage && (
          <div>
            <div style={{ 
              textAlign: 'center',
              marginBottom: '24px'
            }}>
              <h3 style={{ color: '#1a202c', marginBottom: '16px' }}>
                Review Your Photo
              </h3>
              <div style={{
                display: 'inline-block',
                padding: '8px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '50%',
                marginBottom: '16px'
              }}>
                <img
                  src={capturedImage}
                  alt="Captured face"
                  style={{
                    width: '200px',
                    height: '200px',
                    objectFit: 'cover',
                    borderRadius: '50%',
                    border: '3px solid white'
                  }}
                />
              </div>
              <p style={{ color: '#4a5568', maxWidth: '400px', margin: '0 auto' }}>
                {isRegistration 
                  ? 'This photo will be used to create your face template for future logins. Make sure your face is clearly visible.'
                  : 'This photo will be compared with your registered face template for verification.'
                }
              </p>
            </div>

            <div className="modal-actions">
              <button type="button" className="modal-button secondary" onClick={retakePhoto}>
                📷 Retake Photo
              </button>
              <button
                type="button"
                className="modal-button primary"
                onClick={handleVerification}
                disabled={loading}
              >
                {isRegistration ? '✅ Register Face' : '🔐 Verify & Login'}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Processing */}
        {step === 4 && loading && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '48px', marginBottom: '24px' }}>
              {isRegistration ? '🔄' : '🔍'}
            </div>
            <h3 style={{ color: '#1a202c', marginBottom: '16px' }}>
              {isRegistration ? 'Registering Your Face...' : 'Verifying Your Identity...'}
            </h3>
            <div className="loading-spinner" style={{ margin: '20px auto' }}></div>
            <p style={{ color: '#4a5568', fontSize: '16px', marginBottom: '8px' }}>
              {processingStep || 'Processing...'}
            </p>
            <p style={{ color: '#718096', fontSize: '14px' }}>
              Please wait while we process your image
            </p>
          </div>
        )}

        {/* Hidden canvas for image capture */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <div style={{ 
          marginTop: '20px', 
          padding: '12px', 
          background: '#f7fafc', 
          borderRadius: '8px', 
          fontSize: '12px', 
          color: '#718096',
          textAlign: 'center'
        }}>
          <strong>🔒 Privacy Notice:</strong> Your facial data is encrypted and stored securely. 
          We only use this information for authentication purposes and never share it with third parties.
        </div>
      </div>
    </div>
  );
};

export default FaceVerification;