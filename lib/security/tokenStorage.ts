import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'vivra_auth_token';
const ROLE_KEY  = 'vivra_user_role';
const USER_KEY  = 'vivra_user_data';

export const tokenStorage = {
  saveToken:  (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  getToken:   ()              => SecureStore.getItemAsync(TOKEN_KEY),
  deleteToken:()              => SecureStore.deleteItemAsync(TOKEN_KEY),

  saveRole:   (role: string)  => SecureStore.setItemAsync(ROLE_KEY, role),
  getRole:    ()              => SecureStore.getItemAsync(ROLE_KEY),
  deleteRole: ()              => SecureStore.deleteItemAsync(ROLE_KEY),

  saveUser:   (data: string)  => SecureStore.setItemAsync(USER_KEY, data),
  getUser:    ()              => SecureStore.getItemAsync(USER_KEY),
  deleteUser: ()              => SecureStore.deleteItemAsync(USER_KEY),

  clearAll:   async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(ROLE_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  },
};
