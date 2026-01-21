# Requirements Document

## Introduction

This feature adds a local Python-based smile makeover (teeth whitening) capability to the Dentalux Laravel application. The system will process user-uploaded photos using computer vision techniques (dlib facial landmarks) to detect teeth and apply whitening effects, providing an alternative to the existing n8n webhook integration.

## Glossary

- **Dentalux System**: The Laravel-based dental smile design application
- **Python Processor**: The Python script that performs facial landmark detection and teeth whitening
- **Facial Landmarks**: 68 coordinate points detected on a human face using dlib
- **Teeth Region**: The area defined by facial landmark points 60-68 (inner mouth/teeth area)
- **Whitening Algorithm**: The image processing technique that increases brightness and reduces saturation in the teeth region
- **Laravel Controller**: The PHP controller that orchestrates image upload and Python script execution
- **Process Manager**: Symfony Process component used to execute Python scripts from PHP

## Requirements

### Requirement 1

**User Story:** As a user, I want to upload a photo and have my teeth automatically whitened, so that I can preview a smile makeover result.

#### Acceptance Criteria

1. WHEN a user uploads a valid image file (JPEG, PNG, JPG, WEBP) THEN the Dentalux System SHALL accept the file and store it in the public/uploads directory
2. WHEN the image file size exceeds 10MB THEN the Dentalux System SHALL reject the upload and display an error message
3. WHEN a user submits the form with a valid image THEN the Dentalux System SHALL invoke the Python Processor with the image path
4. WHEN the Python Processor completes successfully THEN the Dentalux System SHALL display both the original and processed images to the user
5. WHEN the Python Processor fails THEN the Dentalux System SHALL display a user-friendly error message

### Requirement 2

**User Story:** As a developer, I want the Python script to detect facial landmarks and identify the teeth region, so that whitening can be applied accurately.

#### Acceptance Criteria

1. WHEN the Python Processor receives an image path THEN the Python Processor SHALL load the image using OpenCV or PIL
2. WHEN the image is loaded THEN the Python Processor SHALL use dlib with shape_predictor_68_face_landmarks.dat to detect facial landmarks
3. WHEN facial landmarks are detected THEN the Python Processor SHALL extract points 60-68 as the teeth region coordinates
4. WHEN no face is detected in the image THEN the Python Processor SHALL output "Hata: Yüz bulunamadı" and exit with error code
5. WHEN multiple faces are detected THEN the Python Processor SHALL process the largest detected face

### Requirement 3

**User Story:** As a developer, I want the Python script to apply a whitening effect to the detected teeth region, so that the result looks natural and professional.

#### Acceptance Criteria

1. WHEN the teeth region is identified THEN the Python Processor SHALL create a mask covering the teeth area
2. WHEN the mask is created THEN the Python Processor SHALL apply whitening by increasing brightness and reducing saturation in the masked region
3. WHEN whitening is applied THEN the Python Processor SHALL blend the result smoothly to avoid harsh edges
4. WHEN the processing is complete THEN the Python Processor SHALL save the result with "_processed.jpg" suffix
5. WHEN the processed image is saved THEN the Python Processor SHALL output only the processed image path to stdout

### Requirement 4

**User Story:** As a developer, I want the Laravel controller to execute the Python script safely and handle its output, so that the system is reliable and maintainable.

#### Acceptance Criteria

1. WHEN the controller receives an upload request THEN the Dentalux System SHALL validate the image file before processing
2. WHEN the image is valid THEN the Dentalux System SHALL generate a unique filename and save it to public/uploads
3. WHEN the image is saved THEN the Dentalux System SHALL execute the Python Processor using Symfony Process with absolute file path
4. WHEN the Python script executes THEN the Dentalux System SHALL capture stdout and stderr output
5. WHEN the Python script completes successfully THEN the Dentalux System SHALL parse the output to extract the processed image path
6. WHEN the Python script fails THEN the Dentalux System SHALL log the error and return an appropriate error response
7. WHEN processing completes THEN the Dentalux System SHALL pass both original and processed image paths to the result view

### Requirement 5

**User Story:** As a system administrator, I want proper error handling and logging throughout the process, so that I can troubleshoot issues effectively.

#### Acceptance Criteria

1. WHEN any error occurs in the Python Processor THEN the Python Processor SHALL use try-except blocks to catch exceptions
2. WHEN an exception is caught THEN the Python Processor SHALL output a descriptive error message to stderr
3. WHEN the Laravel controller encounters an error THEN the Dentalux System SHALL log the error with context information
4. WHEN the Python script times out (>60 seconds) THEN the Dentalux System SHALL terminate the process and return a timeout error
5. WHEN file permissions prevent writing THEN the Dentalux System SHALL return a clear error message about permission issues

### Requirement 6

**User Story:** As a developer, I want clear routing configuration, so that the smile makeover feature is accessible and well-organized.

#### Acceptance Criteria

1. WHEN routes are defined THEN the Dentalux System SHALL provide a GET route to display the upload form
2. WHEN routes are defined THEN the Dentalux System SHALL provide a POST route to handle image processing
3. WHEN the POST route is accessed THEN the Dentalux System SHALL invoke the SmileMakeoverController processImage method
4. WHEN processing completes THEN the Dentalux System SHALL redirect to a result view with original and processed images
