const Joi = require("joi");


function validateBody(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            return res.status(400).json({
                message: "Validation failed",
                errors: error.details.map(item => item.message)
            });
        }

        req.body = value;
        next();
    };
}


function validateParams(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.params, {
            abortEarly: false
        });

        if (error) {
            return res.status(400).json({
                message: "Invalid request parameters",
                errors: error.details.map(item => item.message)
            });
        }

        req.params = value;
        next();
    };
}


function validateQuery(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            return res.status(400).json({
                message: "Invalid query parameters",
                errors: error.details.map(item => item.message)
            });
        }

        req.validatedQuery = value;
        next();
    };
}

module.exports = {
    validateBody,
    validateParams,
    validateQuery
};

