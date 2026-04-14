const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const handlebars = require('handlebars');

class EmailService {
  constructor() {
    this.compayThemeData = {
      // Basic email metadata
      locale: 'en',
      textDirection: 'ltr',
      emailType: 'OTP Verification',
      subject: 'Your OTP Code',
      previewText: 'Your verification code is ready. Use it to complete your login.',


      // Theme configuration
      theme: {
        // Colors
        backgroundColor: '#f4f4f4',
        containerBackground: '#ffffff',
        textColor: '#333333',
        headingColor: '#1a1a1a',
        subheadingColor: '#666666',
        primaryColor: '#0056b3',
        primaryColorHover: '#004494',
        mutedTextColor: '#888888',
        linkColor: '#0056b3',
        linkHoverColor: '#004494',

        // Typography
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        monospaceFont: "'Courier New', Courier, monospace",
        headingFontSize: '28px',
        headingFontWeight: '600',
        subheadingFontSize: '18px',
        bodyFontSize: '16px',
        footerFontSize: '14px',
        legalFontSize: '12px',
        smallFontSize: '14px',
        lineHeight: '1.6',

        // Layout
        borderRadius: '8px',
        boxShadow: '0 5px 15px rgba(0, 0, 0, 0.06)',
        border: 'none',

        // OTP/Verification specific
        otpFontSize: '36px',
        otpFontWeight: '700',
        otpLetterSpacing: '6px',
        otpBackground: '#f8f9fa',
        otpBorder: '2px solid #e9ecef',
        highlightBackground: '#f8f9fa',
        highlightBorder: '1px solid #e9ecef',

        // Buttons
        buttonTextColor: '#ffffff',
        buttonPadding: '12px 24px',
        buttonBorderRadius: '6px',
        buttonFontWeight: '600',
        buttonFontSize: '16px',

        // Alert colors
        infoBackground: '#e3f2fd',
        infoBorder: '1px solid #bbdefb',
        infoTextColor: '#1565c0',
        warningBackground: '#fff3e0',
        warningBorder: '1px solid #ffcc02',
        warningTextColor: '#ef6c00',
        successBackground: '#e8f5e8',
        successBorder: '1px solid #c8e6c9',
        successTextColor: '#2e7d32',

        // Footer
        footerBorder: '1px solid #e9ecef',
        footerTextColor: '#666666',

        // Dark mode support
        darkMode: {
          backgroundColor: '#121212',
          textColor: '#ffffff',
          headingColor: '#ffffff',
          mutedTextColor: '#b0b0b0'
        },

        // High contrast
        highContrastBorder: '#000000'
      },

      // Company branding
      branding: {
        companyName: 'Agent360',
        logoUrl: 'https://files.readme.io/e6eb1471ec986f5d4d715426c9f40f0407d38e4ab8c422486ecd2fac878323a1-ChatGPT_Image_Jul_25_2025_11_53_39_AM.png',
        logoMaxWidth: '150px',
        logoWidth: '150',
        logoHeight: 'auto',
        address: 'Agent360 Inc., 123 Fintech Blvd, Lagos, Nigeria'
      },


      // Main content
      content: {
        title: 'Your OTP Code',
        subtitle: null,
        message: 'Use the OTP below to proceed with your verification. This code is valid for 10 minutes.',
        textAlign: 'center'
      },

      // Verification section

      // Call-to-action buttons
      cta: [
        {
          text: 'Contact Support',
          url: 'https://agent360.example.com/support',
          ariaLabel: 'Contact our support team for assistance',
          secondary: true, // Makes it a secondary button style
          target: '_blank'
        }
      ],

      // Alert/Security notice
      security: {
        showNotice: true,
        message: 'Never share this code with anyone. Agent360 will never ask for your verification code via phone or email.',
        reportLink: 'https://agent360.example.com/security/report'
      },

      // Social media (optional)
      social: {
        enabled: false, // Set to true if you want social media links
        platforms: [
          {
            name: 'Twitter',
            url: 'https://twitter.com/agent360',
            iconUrl: 'https://agent360.example.com/icons/twitter.png'
          },
          {
            name: 'LinkedIn',
            url: 'https://linkedin.com/company/agent360',
            iconUrl: 'https://agent360.example.com/icons/linkedin.png'
          }
        ]
      },

      // Footer configuration
      footer: {
        companyInfo: 'This message was sent by Agent360, your trusted fintech partner.',
        contactInfo: 'Questions? Contact us at support@agent360.com or +234-xxx-xxxx',
        links: [
          {
            text: 'Privacy Policy',
            url: 'https://agent360.example.com/privacy',
            target: '_blank'
          },
          {
            text: 'Terms of Service',
            url: 'https://agent360.example.com/terms',
            target: '_blank'
          },
          {
            text: 'Help Center',
            url: 'https://agent360.example.com/help',
            target: '_blank'
          }
        ],
        legal: 'This email was sent to a registered Agent360 user. Please do not reply to this automated message.',
        copyright: 'Agent360 Inc. All rights reserved.'
      },

      // // Unsubscribe management
      // unsubscribe: {
      //   enabled: true,
      //   url: `https://agent360.example.com/unsubscribe?email=${encodeURIComponent(to)}&type=transactional`,
      //   instantUrl: `https://agent360.example.com/unsubscribe/instant?token=` // You'll need to implement generateUnsubscribeToken
      // },

      // Analytics and tracking


      // Internationalization strings
      i18n: {
        greeting: 'Hello',
        verificationCodeLabel: 'Your verification code',
        expiresIn: 'This code expires in',
        securityNotice: 'Security Notice',
        reportSuspiciousActivity: 'Report suspicious activity',
        unsubscribeText: 'Don\'t want to receive these emails?',
        // unsubscribeLink: 'Unsubscribe',
        // unsubscribeInstant: 'Unsubscribe instantly'
      }
    };

    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: process.env.MAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      }
    });

    this.templatesPath = path.join(__dirname, '../templates/emails');
  }

  compileTemplate(templateName, variables) {
    const templateFile = path.join(this.templatesPath, `${templateName}.hbs`);
    const templateSource = fs.readFileSync(templateFile, 'utf8');
    const compiled = handlebars.compile(templateSource);
    return compiled(variables);
  }

  async sendMail({ to, subject, html, text }) {
    const mailOptions = {
      from: `"Credio Support" <${process.env.MAIL_USER}>`,
      to,
      subject,
      text: text || this.stripHtml(html),
      html
    };
    return this.transporter.sendMail(mailOptions);
  }

  stripHtml(html) {
    return html.replace(/<\/?[^>]+(>|$)/g, "");
  }

  async sendVerificationEmail(to, token) {
    const url = `https://yourapp.com/verify-email?token=${token}`;
    const html = this.compileTemplate('verification', {
      url,
      subject: 'Verify Your Email',
      buttonText: 'Verify Email'
    });

    return this.sendMail({
      to,
      subject: 'Verify Your Email',
      html
    });
  }

  async sendOtpEmail(to, otp) {
    const html = this.compileTemplate('otp', {
      ...this.compayThemeData,
      currentYear: new Date().getFullYear(),

      recipient: {
        name: null, // Can be populated if available
        email: to
      },
      tracking: {
        enabled: true,
        pixels: [
          {
            url: `https://agent360.example.com/tracking/pixel?email=${encodeURIComponent(to)}&type=otp&timestamp=${Date.now()}`
          },
          {
            url: `https://agent360.example.com/analytics/email-opened?user=${encodeURIComponent(to)}&campaign=otp-verification`
          }
        ]
      },
      verification: {
        title: 'Verification Code',
        code: otp,
        instructions: 'Enter this code in the verification field to continue.',
        expiryTime: '10 minutes'
      },
    });


    return this.sendMail({
      to,
      subject: 'Your OTP Code',
      html
    });
  }

}

module.exports = new EmailService();
