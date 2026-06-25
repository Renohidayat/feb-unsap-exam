const DB_NAME = 'FebUnsapExamDB';
const DB_VERSION = 1;
const STORE_NAME = 'exam_answers';

export class LocalDB {
    static db = null;

    static async init() {
        if (this.db) return this.db;
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            
            request.onerror = (event) => {
                console.error("Database error: ", event.target.errorCode);
                reject(event.target.errorCode);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: ['examId', 'questionId'] });
                }
            };
        });
    }

    static async saveAnswer(examId, questionId, answerText) {
        await this.init();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            
            const request = store.put({ 
                examId, 
                questionId, 
                answerText, 
                timestamp: new Date().getTime() 
            });

            request.onsuccess = () => resolve(true);
            request.onerror = (e) => reject(e);
        });
    }

    static async getAnswer(examId, questionId) {
        await this.init();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get([examId, questionId]);

            request.onsuccess = (e) => resolve(e.target.result ? e.target.result.answerText : '');
            request.onerror = (e) => reject(e);
        });
    }

    static async clearExamAnswers(examId) {
        await this.init();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.openCursor();

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    if (cursor.value.examId === examId) {
                        cursor.delete();
                    }
                    cursor.continue();
                } else {
                    resolve(true);
                }
            };
            request.onerror = (e) => reject(e);
        });
    }
}
