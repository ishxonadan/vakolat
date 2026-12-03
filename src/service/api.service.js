const API_BASE_URL = ""

// Helper function to handle 401 errors
const handleUnauthorized = () => {
  // Import auth service and router dynamically to avoid circular dependencies
  import('./auth.service').then(({ default: authService }) => {
    authService.logout()
  })
  
  // Redirect to login page
  window.location.href = '/auth/login'
}

const ApiService = {
  async get(endpoint, options = {}) {
    const token = localStorage.getItem("token")
    
    // Build query string if params are provided
    let url = `${API_BASE_URL}/api${endpoint}`
    if (options.params) {
      const queryParams = new URLSearchParams()
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value)
        }
      })
      const queryString = queryParams.toString()
      if (queryString) {
        url += `?${queryString}`
      }
    }
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    return await response.json()
  },

  async post(endpoint, data) {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    return await response.json()
  },

  async put(endpoint, data) {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    return await response.json()
  },

  async delete(endpoint, data) {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: data ? JSON.stringify(data) : undefined,
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    return await response.json()
  },

  async patch(endpoint, data) {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: data ? JSON.stringify(data) : undefined,
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    return await response.json()
  },

  async download(endpoint, options = {}) {
    const token = localStorage.getItem("token")

    let url = `${API_BASE_URL}/api${endpoint}`
    if (options.params) {
      const queryParams = new URLSearchParams()
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value)
        }
      })
      const queryString = queryParams.toString()
      if (queryString) {
        url += `?${queryString}`
      }
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (response.status === 401) {
      handleUnauthorized()
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      const err = new Error(body.message || body.error || "Network error")
      err.status = response.status
      err.payload = body
      throw err
    }

    const blob = await response.blob()
    const disposition = response.headers.get("Content-Disposition") || ""
    const match = disposition.match(/filename="?([^"]+)"?/i)
    const filename = match?.[1] || options.filename || "download.bin"
    return { blob, filename }
  },
}

export default ApiService
