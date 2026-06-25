export class Router {
    constructor(rootElementId) {
        this.rootElement = document.getElementById(rootElementId);
        this.routes = {};
        this.currentRoute = null;
        this.history = [];
    }

    addRoute(path, renderFunction, onUnmount) {
        this.routes[path] = {
            render: renderFunction,
            onUnmount: onUnmount
        };
    }

    async navigate(path, params = {}) {
        if (this.currentRoute && this.routes[this.currentRoute] && this.routes[this.currentRoute].onUnmount) {
            this.routes[this.currentRoute].onUnmount();
        }

        this.currentRoute = path;
        this.history.push(path);

        // Clear root element
        this.rootElement.innerHTML = '';

        if (!this.routes[path]) {
            // Lazy load the screen module
            await this.loadScreenModule(path);
        }

        if (this.routes[path]) {
            const content = await this.routes[path].render(params);
            if (content) {
                this.rootElement.appendChild(content);
            }
        } else {
            console.error(`Route not found: ${path}`);
            this.rootElement.innerHTML = `<div class="screen center-content text-error"><h1>404 Not Found</h1><p>Route ${path} does not exist.</p></div>`;
        }
    }

    async loadScreenModule(path) {
        try {
            // Map path ke nama file screen
            // /exam-dashboard -> dashboard.js
            // /profile -> profile.js
            const pathMap = {
                '/': 'splash',
                '/exam-dashboard': 'dashboard',
                '/geofence-failure': 'geofence-failure',
                '/post-exam': 'post-exam',
                '/pre-exam': 'pre-exam',
                '/seb-entry': 'seb-entry',
            };
            const screenName = pathMap[path] || path.substring(1);
            // Dynamic import
            const module = await import(`./screens/${screenName}.js`);
            
            // Expected that each screen module calls window.appRouter.addRoute inside its init or we auto-register
            if (module.render) {
                this.addRoute(path, module.render, module.onUnmount);
            }
        } catch (e) {
            console.error(`Failed to load screen module for ${path}`, e);
        }
    }

    goBack() {
        if (this.history.length > 1) {
            this.history.pop(); // Remove current
            const previousPath = this.history.pop(); // Get previous
            this.navigate(previousPath);
        }
    }
}
