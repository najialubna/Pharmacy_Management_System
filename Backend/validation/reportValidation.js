
const Joi = require("joi");

const dateSchema = Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value, helpers) => {
        const date = new Date(value + "T00:00:00Z");

        if (
            isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== value
        ) {
            return helpers.error("date.invalid");
        }

        return value;
    })
    .messages({
        "string.pattern.base": "Date must be in YYYY-MM-DD format",
        "date.invalid": "Please provide a valid calendar date"
    });

const reportDateSchema = Joi.object({
    startDate: dateSchema.required(),
    endDate: dateSchema.required()
}).custom((value, helpers) => {

    if (value.startDate > value.endDate) {
        return helpers.error("date.range");
    }

    return value;

}).messages({
    "date.range": "Start date cannot be after end date"
});

module.exports = {
    reportDateSchema
};
