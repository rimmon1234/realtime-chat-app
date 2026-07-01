export function formatMessageTime(date){
    return new Date(date).toLocaleTimeString("en-US",{
        hour:"2-digit",
        minute:"2-digit",
        hour12:true
    });
}

export function formatMessageDateSeparator(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    
    // Reset hours to compare calendar days
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const diffTime = today - targetDate;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return "Today";
    } else if (diffDays === 1) {
        return "Yesterday";
    } else if (diffDays > 1 && diffDays <= 3) {
        return date.toLocaleDateString("en-US", { weekday: "long" });
    } else {
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
}