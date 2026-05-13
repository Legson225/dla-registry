// src/routes/campaign.routes.js
const express            = require('express');
const router             = express.Router();
const CampaignController = require('../controllers/CampaignController');
const { authenticate }   = require('../middleware/auth.middleware');

router.use(authenticate); // Toutes les routes requièrent un JWT

router.get   ('/',                  CampaignController.list);
router.get   ('/:id',               CampaignController.getOne);
router.post  ('/marketing',         CampaignController.createMarketing);
router.post  ('/advertising',       CampaignController.createAdvertising);
router.post  ('/email',             CampaignController.createEmail);
router.post  ('/:id/launch',        CampaignController.launch);
router.delete('/:id',               CampaignController.remove);

module.exports = router;
