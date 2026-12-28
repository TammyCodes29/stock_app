'use client'

import { useState, type FormEvent } from 'react'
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
import { Camera } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

const UserDropdown = ({ user, isAdmin = false }: { user: User; isAdmin?: boolean }) => {
    const router= useRouter();
    const [avatarImage, setAvatarImage] = useState(user.image ?? null);
    const [avatarUrl, setAvatarUrl] = useState(user.image ?? '');
    const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
    const [isSavingAvatar, setIsSavingAvatar] = useState(false);
    const [avatarError, setAvatarError] = useState('');

    const handleSignOut = async () => {
        await signOut();
        router.push("/sign-in");
    }

    const handleAvatarSave = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSavingAvatar(true);
        setAvatarError('');

        try {
            const result = await updateAvatarImage(avatarUrl);
            if (!result.success) {
                setAvatarError(result.error);
                return;
            }

            setAvatarImage(result.image);
            setIsAvatarDialogOpen(false);
            router.refresh();
        } catch {
            setAvatarError('Could not update your profile photo. Please try again.');
        } finally {
            setIsSavingAvatar(false);
        }
    }

    const openAvatarDialog = () => {
        setAvatarUrl(avatarImage ?? '');
        setAvatarError('');
        setIsAvatarDialogOpen(true);
    }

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
                            onClick={handleSignOut}
                            className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                        >
                            Logout
                        </DropdownMenuItem>
                        <nav className="sm:hidden">
                            <NavItems isAdmin={isAdmin}/>
                        </nav>
                    </DropdownMenuGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={isAvatarDialogOpen} onOpenChange={setIsAvatarDialogOpen}>
                <DialogContent className="border border-gray-700 bg-[#111a31] text-gray-200">
                    <form onSubmit={handleAvatarSave} className="space-y-5">
                        <DialogHeader>
                            <DialogTitle>Change profile photo</DialogTitle>
                            <DialogDescription>
                                Add a secure image URL for your avatar. You can also remove your current photo.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <label htmlFor="avatar-url" className="text-sm font-medium text-gray-200">
                                Image URL
                            </label>
                            <Input
                                id="avatar-url"
                                type="url"
                                inputMode="url"
                                autoComplete="url"
                                placeholder="https://example.com/your-photo.jpg"
                                value={avatarUrl}
                                onChange={(event) => setAvatarUrl(event.target.value)}
                                maxLength={2048}
                                aria-invalid={Boolean(avatarError)}
                            />
                            {avatarError && <p role="alert" className="text-sm text-red-400">{avatarError}</p>}
                        </div>
                        <DialogFooter>
                            {avatarImage && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isSavingAvatar}
                                    onClick={() => setAvatarUrl('')}
                                >
                                    Remove photo
                                </Button>
                            )}
                            <Button type="submit" disabled={isSavingAvatar}>
                                {isSavingAvatar ? 'Saving…' : 'Save photo'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    )
}
export default UserDropdown