import colors from 'colors';

export enum LogLevel {
    ERROR = 'ERROR',
    INFO = 'INFO',
    DEBUG = 'DEBUG',
    CUSTOM = 'CUSTOM',
    EMPTY = 'EMPTY'
}

class Logger {
    private static instance: Logger;
    private context: string;
    
    constructor(context: string = 'Logger') {
        this.context = context;
    }

    public static getInstance(): Logger {
        // checks if there is an instance of logger if not make one
        if (!Logger.instance) {
            Logger.instance = new Logger('Global');
        }
        return Logger.instance;
    }
    
    // function for formatting the messages outputted in the console
    private formatMessage(level: LogLevel, message: string, ...args: any[]): string {
        const timestamp = new Date().toUTCString();
        const formattedArgs = args.length > 0 ? ` ${args.join(' ')}` : '';
        return `[${timestamp}] [${this.context}] ${level}: ${message}${formattedArgs}`;
    }

    // function to colorize the messages
    private colorize(level: LogLevel, message: string): string {
        switch (level) {
            case LogLevel.ERROR:
                return colors.red(message);
            case LogLevel.INFO:
                return colors.blue(message);
            case LogLevel.DEBUG:
                return colors.yellow(message);
            case LogLevel.CUSTOM:
                return colors.magenta(message);
            default:
                return message;
        }
    }
    
    // public function for outputting errors
    public error(message: string, ...args: any[]): void {
        const formatted = this.formatMessage(LogLevel.ERROR, message, ...args);
        console.error(this.colorize(LogLevel.ERROR, formatted));
    }
    
    // public function for outputting infos
    public info(message: string, ...args: any[]): void {
        const formatted = this.formatMessage(LogLevel.INFO, message, ...args);
        console.info(this.colorize(LogLevel.INFO, formatted));
    }
    
    // public function for outputting debug information (will only show if the environment variable "DEBUG" is true)
    public debug(message: string, ...args: any[]): void {
        if (process.env.DEBUG) {
            const formatted = this.formatMessage(LogLevel.DEBUG, message, ...args);
            console.debug(this.colorize(LogLevel.DEBUG, formatted));
        }
    }
    
    // public function for outputting custom information which is neither info, error or debug 
    public custom(level: string, message: string, ...args: any[]): void {
        const formatted = this.formatMessage(LogLevel.CUSTOM, message, ...args);
        console.log(this.colorize(LogLevel.CUSTOM, `[${level}] ${formatted}`));
    }
    
    // public function for outputting warnings
    public warn(message: string, ...args: any[]): void {
        const formatted = this.formatMessage(LogLevel.DEBUG, message, ...args);
        console.warn(this.colorize(LogLevel.DEBUG, formatted));
    }
}

export default Logger;