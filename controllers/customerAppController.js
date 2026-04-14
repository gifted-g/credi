const customerAppService = require('../services/customerAppService');

function sendDto(res, dto) {
  const code = typeof dto.status === 'number' ? dto.status : 200;
  return res.status(code).json(dto);
}

class CustomerAppController {
  async listTenancies(req, res) {
    try {
      const out = await customerAppService.listTenancies();
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async agentsByTenancy(req, res) {
    try {
      const out = await customerAppService.listAgentsForTenancy(req.params.tenancyValue);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async signUp(req, res) {
    try {
      const out = await customerAppService.signUp(req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async signIn(req, res) {
    try {
      const out = await customerAppService.signIn(req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async refresh(req, res) {
    try {
      const out = await customerAppService.refreshTokens(req.body.refreshToken);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async signOut(req, res) {
    try {
      const out = customerAppService.signOut();
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async me(req, res) {
    try {
      const out = await customerAppService.me(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async settings(req, res) {
    try {
      const out = await customerAppService.getSettings(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async updateProfile(req, res) {
    try {
      const out = await customerAppService.updateProfile(req.accountId, req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async changePassword(req, res) {
    try {
      const out = await customerAppService.changePassword(
        req.accountId,
        req.body.currentPassword,
        req.body.newPassword
      );
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async forgotPassword(req, res) {
    try {
      const out = await customerAppService.forgotPasswordRequest(req.body.phone, req.body.tenancy);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async forgotPasswordVerifyOtp(req, res) {
    try {
      const out = await customerAppService.forgotPasswordVerifyOtp(
        req.body.phone,
        req.body.tenancy,
        req.body.code
      );
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async resetPassword(req, res) {
    try {
      const auth = req.headers.authorization;
      if (auth && auth.startsWith('Bearer ')) {
        const token = auth.split(' ')[1];
        const np = req.body && req.body.newPassword;
        if (!np || String(np).length < 8) {
          return res.status(400).json({
            data: null,
            message: 'newPassword must be at least 8 characters',
            status: 400,
          });
        }
        const out = await customerAppService.resetPasswordWithTempToken(token, np);
        return sendDto(res, out);
      }
      const { phone, tenancy, code, newPassword } = req.body || {};
      if (!phone || !tenancy || !code || !newPassword || String(newPassword).length < 8) {
        return res.status(400).json({
          data: null,
          message: 'phone, tenancy, code, and newPassword (min 8) are required, or use Authorization: Bearer <resetToken> with newPassword',
          status: 400,
        });
      }
      const out = await customerAppService.resetPasswordOneShot(req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async send2faOtp(req, res) {
    try {
      const out = await customerAppService.sendPhoneOtp(req.body.phone, req.body.tenancy, '2fa');
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async verify2faOtp(req, res) {
    try {
      const out = await customerAppService.verifyPhoneOtp(
        req.body.phone,
        req.body.tenancy,
        req.body.code,
        '2fa'
      );
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async kycSelfie(req, res) {
    try {
      const out = await customerAppService.saveKycSelfiePublic(
        req.body.tenancy,
        req.body.phone,
        req.body.image
      );
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async supportChatSession(req, res) {
    try {
      const out = await customerAppService.createSupportChatSession(req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async notificationSettings(req, res) {
    try {
      const out = await customerAppService.updateNotificationSettings(req.accountId, req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async securitySettings(req, res) {
    try {
      const out = await customerAppService.updateSecuritySettings(req.accountId, req.body);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async agentsMe(req, res) {
    try {
      const out = await customerAppService.getAgentMe(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async creditScore(req, res) {
    try {
      const out = await customerAppService.getCreditScore(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async notifications(req, res) {
    try {
      const out = await customerAppService.listNotifications(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async notificationRead(req, res) {
    try {
      const out = await customerAppService.markNotificationRead(req.accountId, req.body.id);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async notificationsReadAll(req, res) {
    try {
      const out = await customerAppService.markAllNotificationsRead(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async accounts(req, res) {
    try {
      const out = await customerAppService.getAccounts(req.accountId);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async transactionsRecent(req, res) {
    try {
      const out = await customerAppService.getRecentTransactions(req.accountId, req.query.limit);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }

  async accountTransactions(req, res) {
    try {
      const out = await customerAppService.getAccountTransactions(req.accountId, req.query);
      return sendDto(res, out);
    } catch (err) {
      return res.status(500).json({ data: null, message: err.message, status: 500, error: err });
    }
  }
}

const c = new CustomerAppController();
module.exports = c;
