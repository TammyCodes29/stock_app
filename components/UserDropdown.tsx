'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent, DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {useRouter} from "next/navigation";
import {Button} from "@/components/ui/button";
import NavItems from "@/components/NavItems";
import {signOut} from "@/lib/actions/auth.actions";
import { updateAvatarImage } from '@/lib/actions/profile.actions';
import { removePushSubscription } from '@/lib/actions/push-subscription.actions';
import PushNotificationSettings from '@/components/PushNotificationSettings';
import { BellRing, Camera, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import EmailNotificationSettings from '@/components/EmailNotificationSettings';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

const UserDropdown = ({ user }: { user: User }) => {
    const router= useRouter();
    const [avatarImage, setAvatarImage] = useState(user.image ?? null);
    const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
    const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
    const [isPushDialogOpen, setIsPushDialogOpen] = useState(false);
    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [isSavingAvatar, setIsSavingAvatar] = useState(false);
    const [isReadingAvatar, setIsReadingAvatar] = useState(false);
    const [avatarError, setAvatarError] = useState('');
    const avatarReaderRef = useRef<FileReader | null>(null);

    useEffect(() => () => {
        avatarReaderRef.current?.abort();
        avatarReaderRef.current = null;
    }, []);

    const cancelAvatarRead = () => {
        const reader = avatarReaderRef.current;
        avatarReaderRef.current = null;
        if (reader?.readyState === FileReader.LOADING) reader.abort();
        setIsReadingAvatar(false);
    };

    const handleSignOut = async () => {
        try {
            const registration = await navigator.serviceWorker?.getRegistration();
            const subscription = await registration?.pushManager.getSubscription();
            if (subscription) {
                try {
                    await removePushSubscription(subscription.endpoint);
                } finally {
                    await subscription.unsubscribe();
                }
            }
        } catch {
            // Signing out must continue if this browser cannot remove its push subscription.
        }
        await signOut();
        router.push("/sign-in");
    }

    const saveAvatar = async (image: string | null) => {
        setIsSavingAvatar(true);
        setAvatarError('');

        try {
            const result = await updateAvatarImage(image);
            if (!result.success) {
                setAvatarError(result.error);
                return;
            }

            setAvatarImage(result.image);
            setSelectedAvatar(null);
            setIsAvatarDialogOpen(false);
            router.refresh();
        } catch {
            setAvatarError('Could not update your profile photo. Please try again.');
        } finally {
            setIsSavingAvatar(false);
        }
    }

    const handleAvatarSave = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedAvatar) {
            setAvatarError('Choose an image from your device before saving.');
            return;
        }
        await saveAvatar(selectedAvatar);
    }

    const handleAvatarFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;

        cancelAvatarRead();
        setAvatarError('');
        setSelectedAvatar(null);
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            setAvatarError('Choose a PNG, JPEG, or WebP image.');
            return;
        }
        if (file.size > 512 * 1024) {
            setAvatarError('Choose an image smaller than 512 KB.');
            return;
        }

        setIsReadingAvatar(true);
        const reader = new FileReader();
        avatarReaderRef.current = reader;
        reader.onload = () => {
            if (avatarReaderRef.current !== reader) return;
            avatarReaderRef.current = null;
            if (typeof reader.result !== 'string') {
                setAvatarError('This image could not be read. Choose another file.');
            } else {
                setSelectedAvatar(reader.result);
            }
            setIsReadingAvatar(false);
        };
        reader.onerror = () => {
            if (avatarReaderRef.current !== reader) return;
            avatarReaderRef.current = null;
            setAvatarError('This image could not be read. Choose another file.');
            setIsReadingAvatar(false);
        };
        reader.readAsDataURL(file);
    }

    const openAvatarDialog = () => {
        cancelAvatarRead();
        setSelectedAvatar(null);
        setAvatarError('');
        setIsAvatarDialogOpen(true);
    }

    const handleAvatarDialogChange = (open: boolean) => {
        if (!open) {
            cancelAvatarRead();
            setSelectedAvatar(null);
        }
        setIsAvatarDialogOpen(open);
    };

    const avatarFallback = user.name.trim().charAt(0).toUpperCase() || 'U';

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Open account menu"
                            className="rounded-full p-0 hover:bg-gray-700/50"
                        >
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={avatarImage ?? undefined}/>
                                <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                    {avatarFallback}
                                </AvatarFallback>
                            </Avatar>
                        </Button>
                    }
                />
                <DropdownMenuContent
                    align="end"
                    className="min-w-60 border border-gray-700 bg-[#111a31] p-0 text-gray-200 shadow-xl"
                >
                    <DropdownMenuGroup>
                        <DropdownMenuLabel className="px-3 py-3">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10">
                                    <AvatarImage src={avatarImage ?? undefined}/>
                                    <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                        {avatarFallback}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex min-w-0 flex-col">
                                <span className="truncate text-sm font-medium text-gray-100">
                                    {user.name}
                                </span>
                                <span className="truncate text-xs text-gray-400">
                                    {user.email}
                                </span>
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-gray-700"/>
                        <DropdownMenuItem
                            onClick={openAvatarDialog}
                            className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                        >
                            <Camera className="mr-2 size-4" />
                            Change profile photo
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setIsPushDialogOpen(true)}
                            className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                        >
                            <BellRing className="mr-2 size-4" />
                            Stock alert notifications
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setIsEmailDialogOpen(true)}
                            className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                        >
                            <Mail className="mr-2 size-4" />
                            Email notification settings
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={handleSignOut}
                            className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                        >
                            Logout
                        </DropdownMenuItem>
                        <nav className="sm:hidden">
                            <NavItems />
                        </nav>
                    </DropdownMenuGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={isAvatarDialogOpen} onOpenChange={handleAvatarDialogChange}>
                <DialogContent className="border border-gray-700 bg-[#111a31] text-gray-200">
                    <form onSubmit={handleAvatarSave} className="space-y-5">
                        <DialogHeader>
                            <DialogTitle>Change profile photo</DialogTitle>
                            <DialogDescription>
                                Choose a PNG, JPEG, or WebP photo from your device. Images must be 512 KB or smaller.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <label htmlFor="avatar-file" className="text-sm font-medium text-gray-200">
                                Photo from your device
                            </label>
                            <Input
                                id="avatar-file"
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleAvatarFileChange}
                                disabled={isSavingAvatar || isReadingAvatar}
                                aria-invalid={Boolean(avatarError)}
                                className="file:mr-3 file:rounded-md file:border-0 file:bg-yellow-400 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-gray-950"
                            />
                            {(selectedAvatar || avatarImage) && (
                                <Avatar className="mt-3 size-14">
                                    <AvatarImage src={selectedAvatar ?? avatarImage ?? undefined} alt={`${user.name}'s profile photo`} />
                                    <AvatarFallback className="bg-yellow-500 text-yellow-900 font-bold">{avatarFallback}</AvatarFallback>
                                </Avatar>
                            )}
                            {isReadingAvatar && <p className="text-sm text-gray-400">Preparing photo…</p>}
                            {avatarError && <p role="alert" className="text-sm text-red-400">{avatarError}</p>}
                        </div>
                        <DialogFooter>
                            {avatarImage && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isSavingAvatar || isReadingAvatar}
                                    onClick={() => void saveAvatar(null)}
                                >
                                    Remove photo
                                </Button>
                            )}
                            <Button type="submit" disabled={isSavingAvatar || isReadingAvatar || !selectedAvatar}>
                                {isSavingAvatar ? 'Saving…' : 'Save photo'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            {isPushDialogOpen && <PushNotificationSettings open={isPushDialogOpen} onOpenChange={setIsPushDialogOpen} />}
            {isEmailDialogOpen && <EmailNotificationSettings open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen} />}
        </>
    )
}
export default UserDropdown