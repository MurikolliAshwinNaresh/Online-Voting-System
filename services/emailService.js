const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: process.env.EMAIL_PORT == 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection configuration
    this.verifyConnection();
  }

  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('📧 Email service is ready to send messages');
    } catch (error) {
      console.error('❌ Email service configuration error:', error.message);
    }
  }

  async sendOTP(email, otp, type, firstName = '') {
    const subject = this.getEmailSubject(type);
    const html = this.getEmailTemplate(otp, type, firstName);

    const mailOptions = {
      from: {
        name: 'Voting Platform',
        address: process.env.EMAIL_FROM
      },
      to: email,
      subject: subject,
      html: html,
      text: `Your OTP code is: ${otp}. This code will expire in ${process.env.OTP_EXPIRE_MINUTES || 10} minutes.`
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log(`📧 OTP email sent to ${email}: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Failed to send OTP email:', error.message);
      // Don't expose internal email errors to users
      throw new Error('Unable to send verification email. Please try again later.');
    }
  }

  getEmailSubject(type) {
    switch (type) {
      case 'registration':
        return 'Complete Your Voting Platform Registration';
      case 'login':
        return 'Your Voting Platform Login Code';
      case 'password_reset':
        return 'Reset Your Voting Platform Password';
      default:
        return 'Your Verification Code';
    }
  }

  getEmailTemplate(otp, type, firstName) {
    const expireMinutes = process.env.OTP_EXPIRE_MINUTES || 10;
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4f46e5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background-color: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
            .otp-code { font-size: 32px; font-weight: bold; text-align: center; color: #4f46e5; background-color: white; padding: 20px; margin: 20px 0; border-radius: 8px; border: 2px dashed #4f46e5; }
            .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 8px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; font-size: 14px; color: #666; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🗳️ Voting Platform</h1>
            </div>
            <div class="content">
                ${firstName ? `<p>Hello ${firstName},</p>` : '<p>Hello,</p>'}
                
                <p>${this.getEmailMessage(type)}</p>
                
                <div class="otp-code">${otp}</div>
                
                <p><strong>Important:</strong></p>
                <ul>
                    <li>This code will expire in <strong>${expireMinutes} minutes</strong></li>
                    <li>Do not share this code with anyone</li>
                    <li>If you didn't request this code, please ignore this email</li>
                </ul>
                
                <div class="warning">
                    <strong>Security Notice:</strong> For your security, this code can only be used once and will expire automatically.
                </div>
            </div>
            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>&copy; 2025 Voting Platform. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  getEmailMessage(type) {
    switch (type) {
      case 'registration':
        return 'Thank you for registering with our secure voting platform. Please use the following code to complete your registration:';
      case 'login':
        return 'A login attempt was made to your account. Please use the following code to complete your login:';
      case 'password_reset':
        return 'You have requested to reset your password. Please use the following code to proceed:';
      default:
        return 'Please use the following verification code:';
    }
  }
}

module.exports = new EmailService();