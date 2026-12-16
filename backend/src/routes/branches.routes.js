
const express = require('express');

const router = express.Router();

const {
    getBranches,
    createBranch,
    updateBranch,
    updateBranchStatus
} = require('../controllers/branches.controller');

const requireAdmin = require('../middleware/requireAdmin');

// All authenticated users can view branches
router.get('/', getBranches);

// Only administrators can modify branches
router.post('/', requireAdmin, createBranch);
router.put('/:id', requireAdmin, updateBranch);
router.patch('/:id/status', requireAdmin, updateBranchStatus);

module.exports = router;
