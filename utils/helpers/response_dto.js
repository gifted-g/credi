// give me a generic response dto that will be used to return the response from the api.

const responseDto = (data, message, status,error) => {
    return {
        data,
        message,
        status,
        error
    };
};

module.exports = responseDto;