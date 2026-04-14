// give me a generic error capturer middleware that will be used to capture all errors and return a generic error response. using

const responseDto = require('../utils/helpers/response_dto');

const genericErrorCapturer = (err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json(responseDto(null, 'Internal Server Error', 500, err));
};

module.exports = genericErrorCapturer;