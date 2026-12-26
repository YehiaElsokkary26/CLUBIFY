const { body } = require('express-validator')

const registerValidator = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Must be a valid email')
    .matches(/@(student\.)?guc\.edu\.eg$/i).withMessage('Please use your GUC email (@student.guc.edu.eg or @guc.edu.eg)'),
  body('password')
    .isString().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
  body('studentId').optional().isString().isLength({ max: 32 }),
  body('faculty').optional().isString().isLength({ max: 120 }),
  body('year').optional().isInt({ min: 1, max: 7 }).withMessage('Year must be between 1 and 7'),
]

const loginValidator = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Must be a valid email'),
  body('password').isString().notEmpty().withMessage('Password is required'),
]

const resendValidator = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Must be a valid email'),
]

const resetPasswordValidator = [
  body('token').isString().notEmpty().isLength({ max: 4000 }).withMessage('This link is not valid'),
  body('password')
    .isString().withMessage('Password is required')
    // Supabase can't store more than 72 characters
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters'),
]

const deleteMeValidator = [
  body('password').isString().isLength({ min: 1, max: 200 }).withMessage('Enter your password'),
]

const updateMeValidator = [
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('nickname').optional({ values: 'null' }).isString().isLength({ max: 60 }),
  body('gucId').optional().isString().isLength({ max: 32 }),
  body('faculty').optional().isString().isLength({ max: 120 }),
  body('year').optional().isInt({ min: 1, max: 7 }),
  body('bio').optional().isString().isLength({ max: 1000 }),
  body('avatar').optional().isString().isLength({ max: 2000 }),
]

module.exports = { registerValidator, loginValidator, resendValidator, resetPasswordValidator, deleteMeValidator, updateMeValidator }
