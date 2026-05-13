// src/routes/autonomy.routes.js
const express             = require('express');
const router              = express.Router();
const AutonomyController  = require('../controllers/AutonomyController');
const { authenticate }    = require('../middleware/auth.middleware');
const { authorize }       = require('../middleware/auth.middleware');

// Toutes les routes requièrent SUPER_ADMIN
router.use(authenticate);
router.use(authorize('SUPER_ADMIN'));

router.get  ('/status',                    AutonomyController.getStatus);
router.get  ('/decisions',                 AutonomyController.getDecisions);
router.get  ('/decisions/pending',         AutonomyController.getPendingDecisions);
router.post ('/decisions/:id/approve',     AutonomyController.approveDecision);
router.post ('/decisions/:id/reject',      AutonomyController.rejectDecision);
router.post ('/trigger/:agent',            AutonomyController.triggerAgent);
router.get  ('/stats',                     AutonomyController.getStats);

module.exports = router;
