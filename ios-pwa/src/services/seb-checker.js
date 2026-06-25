export class SEBChecker {
    /**
     * Verifies if the application is running inside Safe Exam Browser
     * @returns {boolean} true if SEB is detected or debug mode is on
     */
    static isSEB() {
        const urlParams = new URLSearchParams(window.location.search);
        const isLocal = window.location.hostname === 'localhost' || 
                        window.location.hostname === '127.0.0.1' || 
                        window.location.hostname.startsWith('192.168.') || 
                        window.location.hostname.startsWith('10.');
        if (urlParams.get('debug') === 'true' || isLocal) {
            console.warn("SEB Checker: DEBUG/LOCAL MODE. Skipping SEB validation.");
            return true;
        }

        const userAgent = navigator.userAgent;
        // SEB often appends 'SEB' to the user agent
        const isSEBUserAgent = userAgent.includes('SEB');
        
        // Some SEB versions expose a JS object
        const isSEBObjectPresent = window.SafeExamBrowser !== undefined;

        return isSEBUserAgent || isSEBObjectPresent;
    }
}
