
const API_BASE_URL = window.location.port === '5500'
    ? {
        profile: 'http://localhost:5002',
        login: 'http://localhost:5003',
        game: 'http://localhost:5004',
        statistics: 'http://localhost:5005'
    }
    : {
        profile: '',
        login: '',
        game: '',
        statistics: ''
    };
