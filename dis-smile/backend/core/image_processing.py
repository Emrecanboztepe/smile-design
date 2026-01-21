"""
MediaPipe Face Processing Module
Handles face detection, landmark extraction, and teeth masking
"""
import os
import cv2
import numpy as np
import mediapipe as mp
from typing import Optional, Tuple, List
import logging

# Windows TensorFlow optimization fix
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

logger = logging.getLogger(__name__)

class FaceProcessor:
    """MediaPipe-based face processing for dental applications"""
    
    def __init__(self):
        """Initialize MediaPipe Face Mesh"""
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        
        # Inner lip landmarks (20 points for precise teeth area)
        self.INNER_LIP_INDICES = [
            78, 191, 80, 81, 82, 13, 312, 311, 310, 415,
            308, 324, 318, 402, 317, 14, 87, 178, 88, 95
        ]
        
        logger.info("✅ Face Processor initialized (MediaPipe)")
    
    def detect_face_landmarks(self, image: np.ndarray) -> Optional[List[Tuple[int, int]]]:
        """
        Detect face landmarks using MediaPipe
        
        Args:
            image: Input image as numpy array
            
        Returns:
            List of (x, y) coordinates for inner lip landmarks, or None if no face detected
        """
        try:
            # Convert BGR to RGB for MediaPipe
            rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            results = self.face_mesh.process(rgb_image)
            
            if not results.multi_face_landmarks:
                logger.warning("No face detected in image")
                return None
            
            # Get first face landmarks
            face_landmarks = results.multi_face_landmarks[0]
            h, w = image.shape[:2]
            
            # Extract inner lip coordinates
            lip_points = []
            for idx in self.INNER_LIP_INDICES:
                landmark = face_landmarks.landmark[idx]
                x = int(landmark.x * w)
                y = int(landmark.y * h)
                lip_points.append((x, y))
            
            logger.info(f"✅ Detected {len(lip_points)} lip landmarks")
            return lip_points
            
        except Exception as e:
            logger.error(f"Face detection failed: {e}")
            return None
    
    def create_teeth_mask(self, image: np.ndarray, lip_points: List[Tuple[int, int]]) -> Optional[np.ndarray]:
        """
        Create binary mask for teeth area using simplified algorithm
        
        Args:
            image: Input image
            lip_points: Inner lip landmark coordinates
            
        Returns:
            Binary mask (0-255) or None if failed
        """
        try:
            h, w = image.shape[:2]
            mask = np.zeros((h, w), dtype=np.uint8)
            
            # Step 1: Fill inner lip area
            lip_array = np.array(lip_points, dtype=np.int32)
            cv2.fillPoly(mask, [lip_array], 255)
            
            # Step 2: Moderate dilation (10x10 kernel)
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (10, 10))
            mask = cv2.dilate(mask, kernel, iterations=1)
            
            # Step 3: Strong blur for natural gum transition (25x25)
            mask = cv2.GaussianBlur(mask, (25, 25), 0)
            
            logger.info("✅ Teeth mask created successfully")
            return mask
            
        except Exception as e:
            logger.error(f"Mask creation failed: {e}")
            return None
    
    def process_image(self, image_path: str) -> Tuple[Optional[np.ndarray], Optional[np.ndarray]]:
        """
        Complete face processing pipeline
        
        Args:
            image_path: Path to input image
            
        Returns:
            Tuple of (original_image, teeth_mask) or (None, None) if failed
        """
        try:
            # Load image
            image = cv2.imread(image_path)
            if image is None:
                logger.error(f"Could not load image: {image_path}")
                return None, None
            
            # Detect face landmarks
            lip_points = self.detect_face_landmarks(image)
            if lip_points is None:
                return None, None
            
            # Create teeth mask
            mask = self.create_teeth_mask(image, lip_points)
            if mask is None:
                return None, None
            
            return image, mask
            
        except Exception as e:
            logger.error(f"Image processing failed: {e}")
            return None, None
    
    def __del__(self):
        """Cleanup MediaPipe resources"""
        if hasattr(self, 'face_mesh'):
            self.face_mesh.close()