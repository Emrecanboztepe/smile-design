"""
Email utility functions for sending verification emails and notifications
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import settings
import logging

logger = logging.getLogger(__name__)

def send_email(to_email: str, subject: str, body: str):
    """
    Send an email using SMTP configuration from settings.
    In development mode, it just logs the email content.
    """
    if not settings.mail_server or not settings.mail_username:
        logger.warning(f"⚠️ Mail server not configured. Skipping email to {to_email}")
        logger.info(f"📧 Subject: {subject}")
        logger.info(f"📝 Body: {body}")
        
        # In development, print verification link to console
        if "Verify" in subject:
             print(f"\n🔗 VERIFICATION LINK FOR {to_email}:")
             print("-" * 50)
             import re
             link = re.search(r'href="(http.*?)"', body)
             if link:
                 print(link.group(1))
             else:
                 print(body)
             print("-" * 50 + "\n")
        return True

    try:
        msg = MIMEMultipart()
        msg['From'] = settings.mail_from or settings.mail_username
        msg['To'] = to_email
        msg['Subject'] = subject

        msg.attach(MIMEText(body, 'html'))

        server = smtplib.SMTP(settings.mail_server, settings.mail_port)
        server.starttls()
        server.login(settings.mail_username, settings.mail_password)
        text = msg.as_string()
        server.sendmail(settings.mail_from or settings.mail_username, to_email, text)
        server.quit()
        
        logger.info(f"✅ Email sent to {to_email}")
        return True
    
    except Exception as e:
        logger.error(f"❌ Failed to send email: {str(e)}")
        return False

def send_verification_email(to_email: str, token: str):
    """Send verification email with token link"""
    verification_link = f"{settings.frontend_url}/verify-email?token={token}"
    
    subject = "Verify your DentalUX Account"
    
    body = f"""
    <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
                <h2 style="color: #4f46e5;">Welcome to DentalUX!</h2>
                <p>Thank you for registering. Please verify your email address to activate your account.</p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{verification_link}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Verify Email Address</a>
                </div>
                
                <p>Or click this link: <a href="{verification_link}">{verification_link}</a></p>
                
                <p style="color: #666; font-size: 12px; margin-top: 30px;">
                    If you didn't create an account, please ignore this email.
                </p>
            </div>
        </body>
    </html>
    """
    
    return send_email(to_email, subject, body)
