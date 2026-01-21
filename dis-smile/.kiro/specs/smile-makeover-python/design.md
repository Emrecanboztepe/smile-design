# Design Document

## Overview

The Smile Makeover Python feature integrates local computer vision processing into the Dentalux Laravel application. The system uses a Python script with dlib facial landmark detection to identify teeth regions and apply whitening effects. The Laravel backend orchestrates the workflow by handling file uploads, executing the Python processor, and presenting results to users.

## Architecture

### High-Level Architecture

```
User Browser
    ↓ (Upload Image)
Laravel Controller (SmileMakeoverController)
    ↓ (Save to public/uploads)
    ↓ (Execute via Symfony Process)
Python Processor (smile_processor.py)
    ↓ (Load image, detect face, apply whitening)
    ↓ (Save processed image)
    ↓ (Output path to stdout)
Laravel Controller
    ↓ (Parse output, prepare view data)
    ↓ (Render result view)
User Browser (Display before/after images)
```

### Component Interaction Flow

1. **Upload Phase**: User submits form → Laravel validates → File saved with unique name
2. **Processing Phase**: Laravel invokes Python script → Python detects face → Python applies whitening → Python outputs result path
3. **Display Phase**: Laravel parses output → Laravel renders view with both images

## Components and Interfaces

### 1. SmileMakeoverController (Laravel)

**Responsibilities:**
- Handle HTTP requests for smile makeover feature
- Validate uploaded images
- Execute Python processor via Symfony Process
- Parse Python output and handle errors
- Render result views

**Key Methods:**
- `index()`: Display upload form (GET)
- `processImage(Request $request)`: Handle image upload and processing (POST)

**Dependencies:**
- `Illuminate\Http\Request`
- `Symfony\Component\Process\Process`
- `Illuminate\Support\Facades\Log`
- `Illuminate\Support\Facades\Storage`

### 2. Python Processor Script (smile_processor.py)

**Responsibilities:**
- Accept image path via command-line argument
- Load and validate image file
- Detect facial landmarks using dlib
- Create teeth region mask from landmarks 60-68
- Apply whitening algorithm to masked region
- Save processed image with "_processed.jpg" suffix
- Output processed image path to stdout

**Key Functions:**
- `load_image(path)`: Load image using cv2 or PIL
- `detect_face_landmarks(image)`: Use dlib to find 68 facial points
- `create_teeth_mask(landmarks, image_shape)`: Generate mask for teeth region
- `apply_whitening(image, mask)`: Whiten teeth area
- `save_processed_image(image, original_path)`: Save result with naming convention

**Dependencies:**
- `dlib` (facial landmark detection)
- `cv2` (OpenCV for image processing)
- `numpy` (array operations)
- `sys` (command-line arguments)

### 3. Routes Configuration (web.php)

**Endpoints:**
- `GET /smile-makeover`: Display upload form
- `POST /smile-makeover/process`: Process uploaded image

## Data Models

### File Storage Structure

```
public/
  uploads/
    {unique_id}_original.jpg    # User uploaded image
    {unique_id}_processed.jpg   # Whitened result image
  scripts/
    smile_processor.py           # Python processing script
storage/
  shape_predictor_68_face_landmarks.dat  # dlib model file
```

### Request/Response Data

**Upload Request:**
```php
[
    'image' => UploadedFile,  // Required, max 10MB, jpeg/png/jpg/webp
]
```

**Processing Response:**
```php
[
    'original_image' => '/uploads/{unique_id}_original.jpg',
    'processed_image' => '/uploads/{unique_id}_processed.jpg',
]
```

**Error Response:**
```php
[
    'error' => 'Error message string',
]
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid image acceptance and storage
*For any* valid image file (JPEG, PNG, JPG, WEBP) under 10MB, the system should accept the upload and store it in the public/uploads directory with a unique filename.
**Validates: Requirements 1.1, 4.2**

### Property 2: File size validation
*For any* image file exceeding 10MB, the system should reject the upload and return a validation error.
**Validates: Requirements 1.2**

### Property 3: Python processor invocation
*For any* valid image submission, the Laravel controller should invoke the Python processor with the absolute path to the saved image file.
**Validates: Requirements 1.3, 4.3**

### Property 4: Successful processing output
*For any* successful Python processing execution, both the original and processed image paths should be available in the response data.
**Validates: Requirements 1.4, 4.7**

### Property 5: Error message display
*For any* Python processor failure, the system should return a user-friendly error message and log the error details.
**Validates: Requirements 1.5, 4.6, 5.3**

### Property 6: Image loading capability
*For any* valid image file path provided to the Python processor, the script should successfully load the image into memory.
**Validates: Requirements 2.1**

### Property 7: Facial landmark detection
*For any* loaded image containing a detectable face, the Python processor should identify 68 facial landmark points using dlib.
**Validates: Requirements 2.2**

### Property 8: Teeth region extraction
*For any* detected set of facial landmarks, the Python processor should extract points 60-68 as the teeth region coordinates.
**Validates: Requirements 2.3**

### Property 9: Largest face selection
*For any* image containing multiple detected faces, the Python processor should select and process the largest face by area.
**Validates: Requirements 2.5**

### Property 10: Teeth mask creation
*For any* identified teeth region coordinates, the Python processor should generate a binary mask covering that area.
**Validates: Requirements 3.1**

### Property 11: Whitening effect application
*For any* created teeth mask, the Python processor should increase brightness and reduce saturation in the masked region, resulting in measurably whiter teeth.
**Validates: Requirements 3.2**

### Property 12: Edge blending
*For any* whitening application, the Python processor should apply blending to create smooth transitions at mask boundaries.
**Validates: Requirements 3.3**

### Property 13: Output filename convention
*For any* processed image, the output filename should be the original filename with "_processed.jpg" suffix appended before the extension.
**Validates: Requirements 3.4**

### Property 14: Stdout output format
*For any* successful Python processing, the stdout output should contain only the processed image file path with no additional text.
**Validates: Requirements 3.5**

### Property 15: Validation before processing
*For any* upload request, image validation should complete before any processing or Python script execution occurs.
**Validates: Requirements 4.1**

### Property 16: Process output capture
*For any* Python script execution, both stdout and stderr streams should be captured by the Symfony Process component.
**Validates: Requirements 4.4**

### Property 17: Output path parsing
*For any* successful Python execution, the Laravel controller should correctly parse the stdout output to extract the processed image path.
**Validates: Requirements 4.5**

### Property 18: Exception handling in Python
*For any* error occurring during Python processing, the script should catch the exception and output a descriptive error message to stderr.
**Validates: Requirements 5.1, 5.2**

### Property 19: Timeout handling
*For any* Python script execution exceeding 60 seconds, the Symfony Process should terminate the script and return a timeout error.
**Validates: Requirements 5.4**

### Property 20: Route-to-controller mapping
*For any* POST request to the smile-makeover processing route, the SmileMakeoverController processImage method should be invoked.
**Validates: Requirements 6.3**

### Property 21: Result view redirect
*For any* completed processing, the controller should redirect to a result view with both original and processed image paths available.
**Validates: Requirements 6.4**

## Error Handling

### Laravel Controller Error Handling

1. **Validation Errors**: Return 422 status with validation error messages
2. **File Upload Errors**: Catch and log file system exceptions, return user-friendly messages
3. **Python Execution Errors**: Capture stderr, log full error context, return generic error to user
4. **Timeout Errors**: Detect process timeout, terminate gracefully, inform user of processing delay
5. **Permission Errors**: Detect file permission issues, log details, suggest administrator contact

### Python Script Error Handling

1. **File Not Found**: Check if image path exists before processing, output clear error message
2. **No Face Detected**: Detect when dlib returns no faces, output "Hata: Yüz bulunamadı" to stderr
3. **Model File Missing**: Check for shape_predictor_68_face_landmarks.dat, output clear error if missing
4. **Image Processing Errors**: Wrap all cv2/numpy operations in try-except, output descriptive errors
5. **File Write Errors**: Catch exceptions during image save, output permission or disk space errors

### Error Message Format

**User-Facing Errors (Turkish):**
- "Dosya boyutu çok büyük (maksimum 10MB)"
- "Yüz tespit edilemedi. Lütfen yüzünüzün net göründüğü bir fotoğraf yükleyin"
- "İşlem zaman aşımına uğradı. Lütfen tekrar deneyin"
- "Dosya yüklenirken bir hata oluştu"

**Developer Logs (English):**
- Include full exception stack traces
- Log input parameters (file path, size, etc.)
- Log Python script stdout and stderr
- Include timestamp and request ID for tracing

## Testing Strategy

### Unit Testing Approach

The system will use PHPUnit for Laravel components and pytest for Python components.

**Laravel Unit Tests:**
- Test file validation logic with various file types and sizes
- Test unique filename generation
- Test output parsing logic with sample Python outputs
- Mock Symfony Process to test controller logic in isolation

**Python Unit Tests:**
- Test image loading with various formats
- Test mask creation with sample landmark coordinates
- Test whitening algorithm with sample images
- Test filename generation logic

### Property-Based Testing Approach

The system will use PHPUnit with property testing extensions for Laravel and Hypothesis for Python.

**Configuration:**
- Each property-based test will run a minimum of 100 iterations
- Tests will use random image generators, file size generators, and coordinate generators
- Each test will be tagged with the format: **Feature: smile-makeover-python, Property {number}: {property_text}**

**Laravel Property Tests:**
- Property 1: Generate random valid images, verify acceptance and storage
- Property 2: Generate random oversized files, verify rejection
- Property 3: Generate random valid uploads, verify Python invocation
- Property 15: Generate random requests, verify validation occurs first

**Python Property Tests:**
- Property 6: Generate random valid image paths, verify loading succeeds
- Property 8: Generate random landmark sets, verify points 60-68 extraction
- Property 11: Generate random masks, verify brightness increase and saturation decrease
- Property 13: Generate random filenames, verify "_processed.jpg" suffix

**Integration Property Tests:**
- Property 4: End-to-end test with random images, verify both paths in response
- Property 21: End-to-end test, verify redirect with correct data

### Test Data and Fixtures

**Test Images:**
- Sample faces with clear teeth visibility
- Images with no faces
- Images with multiple faces
- Various image formats (JPEG, PNG, WEBP)
- Various image sizes (under and over 10MB)

**Mock Data:**
- Sample dlib landmark coordinates
- Sample Python stdout/stderr outputs
- Sample file paths for testing

### Testing Tools

- **PHPUnit**: Laravel unit and integration testing
- **pytest**: Python unit testing
- **Hypothesis**: Python property-based testing
- **Mockery**: PHP mocking framework
- **cv2.imread**: For loading test images in Python tests

## Implementation Notes

### Python Dependencies

The Python script requires the following packages:
```
dlib==19.24.0
opencv-python==4.8.0.74
numpy==1.24.3
```

Install via: `pip install dlib opencv-python numpy`

### dlib Model File

The `shape_predictor_68_face_landmarks.dat` file must be downloaded separately:
- Download from: http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2
- Extract and place in: `storage/shape_predictor_68_face_landmarks.dat`
- File size: ~99MB

### Whitening Algorithm Details

The whitening effect will be achieved using LAB color space:
1. Convert image from BGR to LAB
2. Split into L, A, B channels
3. Increase L (lightness) channel values in masked region by 20-30%
4. Merge channels and convert back to BGR
5. Apply Gaussian blur to mask edges for smooth blending

### Performance Considerations

- Expected processing time: 2-5 seconds per image
- Timeout set to 60 seconds to handle edge cases
- Consider adding queue system for high-traffic scenarios
- Python script should be optimized to avoid memory leaks

### Security Considerations

- Validate file extensions and MIME types
- Use unique, unpredictable filenames to prevent overwrites
- Store uploaded files outside web root if possible
- Sanitize file paths before passing to Python script
- Set appropriate file permissions on uploads directory
- Consider adding rate limiting to prevent abuse

