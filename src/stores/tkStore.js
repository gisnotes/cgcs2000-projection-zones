import { defineStore } from 'pinia';
import { setItem, getItem } from '@/utils/storage/localStorage';
import { TK_STORAGE_KEY } from '@/constants/index.js';

export const useTkStore = defineStore('tk', {
  state: () => ({
    tk: getItem(TK_STORAGE_KEY) || import.meta.env.VITE_TDT_TK || '', // 优先读取用户自定义密钥，其次读取构建环境变量
  }),
  actions: {
    updateTk(newValue) {
      this.tk = newValue;
      setItem(TK_STORAGE_KEY, newValue); // 同步更新 localStorage
    },
  },
});
