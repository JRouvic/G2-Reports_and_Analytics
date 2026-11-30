export const requireAuth = (req, res, next) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ error: 'Not authenticated. Please log in.' });
    }
    req.user = req.session.user;
    next();
};

export const requireRole = (...roles) => (req, res, next) => {
    const role = req.user?.role;

    if (!role) {
        return res.status(401).json({ error: 'Not authenticated. Please log in.' });
    }

    if (!roles.includes(role)) {
        return res.status(403).json({
            error: `Access denied. Requires role: ${roles.join(' or ')}.`
        });
    }

    next();
};
