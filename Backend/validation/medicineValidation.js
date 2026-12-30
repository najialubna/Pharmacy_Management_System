const Joi = require("joi");

const medicineSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    category: Joi.string().trim().min(2).max(100).required(),
    company: Joi.string().trim().min(2).max(100).required(),
    purchase_price: Joi.number().min(0).required(),
    price: Joi.number().greater(0).required(),
    quantity: Joi.number().integer().min(0).required(),
    expiry_date: Joi.date().iso().required(),
    image: Joi.string().allow("", null).optional()
});

const medicineIdSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

module.exports = {
    medicineSchema,
    medicineIdSchema
};

