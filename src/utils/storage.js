const DB_ID = 'token_list';

export const StorageService = {
  getTokens() {
    if (window.utools) {
      const doc = window.utools.db.get(DB_ID);
      return doc ? doc.data : [];
    } else {
      const data = localStorage.getItem(DB_ID);
      return data ? JSON.parse(data) : [];
    }
  },

  saveTokens(tokens) {
    if (window.utools) {
      const doc = window.utools.db.get(DB_ID);
      if (doc) {
        window.utools.db.put({ _id: DB_ID, data: tokens, _rev: doc._rev });
      } else {
        window.utools.db.put({ _id: DB_ID, data: tokens });
      }
    } else {
      localStorage.setItem(DB_ID, JSON.stringify(tokens));
    }
  },

  addToken(token) {
    const tokens = this.getTokens();
    tokens.push(token);
    this.saveTokens(tokens);
  },

  updateToken(updatedToken) {
    const tokens = this.getTokens();
    const index = tokens.findIndex(t => t.id === updatedToken.id);
    if (index !== -1) {
      tokens[index] = updatedToken;
      this.saveTokens(tokens);
    }
  },

  removeToken(id) {
    const tokens = this.getTokens();
    const newTokens = tokens.filter(t => t.id !== id);
    this.saveTokens(newTokens);
  }
};
