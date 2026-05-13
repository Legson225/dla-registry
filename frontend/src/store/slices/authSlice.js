import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const r = await api.post('/auth/login', credentials);
    const { user, accessToken, refreshToken } = r.data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    return { user, token: accessToken };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error?.message || 'Erreur de connexion');
  }
});

export const registerUser = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const r = await api.post('/auth/register', data);
    const { user, accessToken, refreshToken } = r.data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    return { user, token: accessToken };
  } catch (e) {
    return rejectWithValue(e.response?.data?.error?.message || "Erreur d'inscription");
  }
});

export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const r = await api.get('/auth/me');
    return r.data.data.user;
  } catch (e) {
    return rejectWithValue(e.response?.data?.error?.message);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: localStorage.getItem('accessToken') || null, // ← recharge le token au démarrage
    loading: false,
    initialized: false,
  },
  reducers: {
    logout(state) {
      state.user  = null;
      state.token = null;
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    },
    setInitialized(state) {
      state.initialized = true;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loginUser.pending,   s => { s.loading = true; })
      .addCase(loginUser.fulfilled, (s, a) => { s.loading = false; s.user = a.payload.user; s.token = a.payload.token; })
      .addCase(loginUser.rejected,  s => { s.loading = false; })

      .addCase(registerUser.pending,   s => { s.loading = true; })
      .addCase(registerUser.fulfilled, (s, a) => { s.loading = false; s.user = a.payload.user; s.token = a.payload.token; })
      .addCase(registerUser.rejected,  s => { s.loading = false; })

      .addCase(fetchMe.fulfilled, (s, a) => { s.user = a.payload; s.initialized = true; })
      .addCase(fetchMe.rejected,  s => { s.initialized = true; s.token = null; });
  },
});

export const { logout, setInitialized } = authSlice.actions;
export default authSlice.reducer;
