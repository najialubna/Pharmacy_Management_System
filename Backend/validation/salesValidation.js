
const Joi = require("joi");

const salesSchema = Joi.object({
    medicine_id: Joi.number().integer().positive().required(),
    customer: Joi.string().trim().min(2).max(100).required(),
    quantity: Joi.number().integer().positive().required(),
    price: Joi.number().min(0).required(),
    total: Joi.number().min(0).required()
});

module.exports = {
    salesSchema
};
