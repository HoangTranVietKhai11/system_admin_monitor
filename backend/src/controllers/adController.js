const express = require('express');
const { ADService } = require('../services/services');
const { requireAuth, apiSuccess, apiError } = require('../middleware/auth');

const router = express.Router();

// All routes require auth
router.use(requireAuth);

/**
 * GET /api/ad/ous
 */
router.get('/ous', async (req, res) => {
  try {
    const result = await ADService.getOUs();
    if (result.success) {
      return apiSuccess(res, { ous: result.data, total: result.data.length });
    }
    return apiError(res, 'Failed to fetch OUs from Micro-Agent', 500);
  } catch (err) {
    return apiError(res, 'Server error fetching OUs', 500, err.message);
  }
});

/**
 * GET /api/ad/groups
 */
router.get('/groups', async (req, res) => {
  try {
    const result = await ADService.getGroups();
    if (result.success) {
      return apiSuccess(res, { groups: result.data, total: result.data.length });
    }
    return apiError(res, 'Failed to fetch groups from Micro-Agent', 500);
  } catch (err) {
    return apiError(res, 'Server error fetching groups', 500, err.message);
  }
});

/**
 * GET /api/ad/gpos
 */
router.get('/gpos', async (req, res) => {
  try {
    const result = await ADService.getGPOs();
    if (result.success) {
      return apiSuccess(res, { gpos: result.data, total: result.data.length });
    }
    return apiError(res, 'Failed to fetch GPOs from Micro-Agent', 500);
  } catch (err) {
    return apiError(res, 'Server error fetching GPOs', 500, err.message);
  }
});

/**
 * POST /api/ad/gpos/link
 */
router.post('/gpos/link', async (req, res) => {
  try {
    const { gpoName, targetDN } = req.body;
    if (!gpoName || !targetDN) return apiError(res, 'Missing gpoName or targetDN', 400);
    const result = await ADService.linkGPO(gpoName, targetDN, req.user.username);
    if (result.success) return apiSuccess(res, null, 'GPO linked successfully');
    return apiError(res, result.error || 'Failed to link GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error linking GPO', 500, err.message);
  }
});

/**
 * POST /api/ad/gpos/unlink
 */
router.post('/gpos/unlink', async (req, res) => {
  try {
    const { gpoName, targetDN } = req.body;
    if (!gpoName || !targetDN) return apiError(res, 'Missing gpoName or targetDN', 400);
    const result = await ADService.unlinkGPO(gpoName, targetDN, req.user.username);
    if (result.success) return apiSuccess(res, null, 'GPO unlinked successfully');
    return apiError(res, result.error || 'Failed to unlink GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error unlinking GPO', 500, err.message);
  }
});

/**
 * GET /api/ad/health
 */
router.get('/health', async (req, res) => {
  try {
    const result = await ADService.getSystemHealth();
    if (result.success) {
      return apiSuccess(res, result.data);
    }
    return apiError(res, 'Failed to fetch health metrics', 500);
  } catch (err) {
    return apiError(res, 'Server error fetching health', 500, err.message);
  }
});

/**
 * GET /api/ad/groups/:dn/members
 */
router.get('/groups/:dn/members', async (req, res) => {
  try {
    const result = await ADService.getGroupMembers(req.params.dn);
    if (result.success) {
      return apiSuccess(res, { members: result.members });
    }
    return apiError(res, result.error || 'Failed to fetch group members', 500);
  } catch (err) {
    return apiError(res, 'Server error fetching members', 500, err.message);
  }
});

/**
 * POST /api/ad/groups/add-member
 */
router.post('/groups/add-member', async (req, res) => {
  try {
    const { groupDN, userDN } = req.body;
    const result = await ADService.addGroupMember(groupDN, userDN, req.user.username);
    if (result.success) {
      return apiSuccess(res, null, 'Member added successfully');
    }
    return apiError(res, result.error || 'Failed to add member', 500);
  } catch (err) {
    return apiError(res, 'Server error adding member', 500, err.message);
  }
});

/**
 * POST /api/ad/groups/remove-member
 */
router.post('/groups/remove-member', async (req, res) => {
  try {
    const { groupDN, userDN } = req.body;
    const result = await ADService.removeGroupMember(groupDN, userDN, req.user.username);
    if (result.success) {
      return apiSuccess(res, null, 'Member removed successfully');
    }
    return apiError(res, result.error || 'Failed to remove member', 500);
  } catch (err) {
    return apiError(res, 'Server error removing member', 500, err.message);
  }
});

/**
 * POST /api/ad/ous/create
 */
router.post('/ous/create', async (req, res) => {
  try {
    const { name, path } = req.body;
    const result = await ADService.createOU(name, path, req.user.username);
    if (result.success) {
      return apiSuccess(res, result.data, 'OU created successfully');
    }
    return apiError(res, result.error || 'Failed to create OU', 500);
  } catch (err) {
    return apiError(res, 'Server error creating OU', 500, err.message);
  }
});

/**
 * POST /api/ad/ous/delete
 */
router.post('/ous/delete', async (req, res) => {
  try {
    const { dn } = req.body;
    const result = await ADService.deleteOU(dn, req.user.username);
    if (result.success) {
      return apiSuccess(res, null, 'OU deleted successfully');
    }
    return apiError(res, result.error || 'Failed to delete OU', 500);
  } catch (err) {
    return apiError(res, 'Server error deleting OU', 500, err.message);
  }
});

/**
 * POST /api/ad/groups/create
 */
router.post('/groups/create', async (req, res) => {
  try {
    const { name, path, category, scope } = req.body;
    const result = await ADService.createGroup(name, path, category, scope, req.user.username);
    if (result.success) {
      return apiSuccess(res, result.data, 'Group created successfully');
    }
    return apiError(res, result.error || 'Failed to create group', 500);
  } catch (err) {
    return apiError(res, 'Server error creating group', 500, err.message);
  }
});

/**
 * POST /api/ad/groups/delete
 */
router.post('/groups/delete', async (req, res) => {
  try {
    const { dn } = req.body;
    const result = await ADService.deleteGroup(dn, req.user.username);
    if (result.success) {
      return apiSuccess(res, null, 'Group deleted successfully');
    }
    return apiError(res, result.error || 'Failed to delete group', 500);
  } catch (err) {
    return apiError(res, 'Server error deleting group', 500, err.message);
  }
});

/**
 * POST /api/ad/gpos/link
 */
router.post('/gpos/link', async (req, res) => {
  try {
    const { gpoName, targetDN } = req.body;
    if (!gpoName || !targetDN) return apiError(res, 'Missing gpoName or targetDN', 400);
    const result = await ADService.linkGPO(gpoName, targetDN, req.user.username);
    if (result.success) return apiSuccess(res, null, 'GPO linked successfully');
    return apiError(res, result.error || 'Failed to link GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error linking GPO', 500, err.message);
  }
});

/**
 * POST /api/ad/gpos/unlink
 */
router.post('/gpos/unlink', async (req, res) => {
  try {
    const { gpoName, targetDN } = req.body;
    if (!gpoName || !targetDN) return apiError(res, 'Missing gpoName or targetDN', 400);
    const result = await ADService.unlinkGPO(gpoName, targetDN, req.user.username);
    if (result.success) return apiSuccess(res, null, 'GPO unlinked successfully');
    return apiError(res, result.error || 'Failed to unlink GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error unlinking GPO', 500, err.message);
  }
});

router.post('/gpos/create', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return apiError(res, 'Missing GPO name', 400);
    const result = await ADService.createGPO(name, req.user.username);
    if (result.success) return apiSuccess(res, result.data, 'GPO created successfully');
    return apiError(res, result.error || 'Failed to create GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error creating GPO', 500, err.message);
  }
});

router.post('/gpos/delete', async (req, res) => {
  try {
    const { guid } = req.body;
    if (!guid) return apiError(res, 'Missing GPO GUID', 400);
    const result = await ADService.deleteGPO(guid, req.user.username);
    if (result.success) return apiSuccess(res, null, 'GPO deleted successfully');
    return apiError(res, result.error || 'Failed to delete GPO', 500);
  } catch (err) {
    return apiError(res, 'Server error deleting GPO', 500, err.message);
  }
});

module.exports = router;
