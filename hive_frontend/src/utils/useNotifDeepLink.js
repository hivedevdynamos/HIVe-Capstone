import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

// Reads all query params from a notification link, hands them to `onOpen`
// as an object, then clears them so a refresh doesn't reopen the record
// and the same notification can be clicked again.
export default function useNotifDeepLink(onOpen) {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.toString();

    useEffect(() => {
        if (!query) return;
        onOpen(Object.fromEntries(new URLSearchParams(query)));
        setSearchParams({}, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);
}