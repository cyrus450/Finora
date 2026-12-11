import axios from 'axios'
export const api = axios.create({ baseURL: '/api', headers: { 'X-Finora-Request': '1' } })
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config.url.startsWith('/auth') &&
      !(error.config.url === '/profile' && error.config.method === 'get')
    )
      window.dispatchEvent(new Event('session-expired'))
    return Promise.reject(
      Object.assign(
        new Error(
          error.response?.data?.error ||
            'Finora cannot reach the server. Check your connection and local services.',
        ),
        { status: error.response?.status },
      ),
    )
  },
)
