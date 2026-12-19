'use client'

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

const UserDropdown = ({ user }: { user: User }) => {
    const router= useRouter();

    const handleSignOut = async () => {
        await signOut();
        router.push("/sign-in");
    }

    return (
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
                            <AvatarImage src="https://github.com/shadcn.png"/>
                            <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                {user.name[0]}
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
                                <AvatarImage src="https://github.com/shadcn.png"/>
                                <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                    {user.name[0]}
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
                        onClick={handleSignOut}
                        className="cursor-pointer px-3 py-2 text-sm font-medium text-gray-200 transition-colors focus:bg-gray-800 focus:text-yellow-500"
                    >
                        Logout
                    </DropdownMenuItem>
                    <nav className="sm:hidden">
                        <NavItems/>
                    </nav>
                </DropdownMenuGroup>



            </DropdownMenuContent>
        </DropdownMenu>
    )
}
export default UserDropdown
{/*<DropdownMenuGroup>*/}
{/*    <DropdownMenuLabel>My Account</DropdownMenuLabel>*/}
{/*    <DropdownMenuSeparator />*/}
{/*    <DropdownMenuItem>Profile</DropdownMenuItem>*/}
{/*    <DropdownMenuItem>Billing</DropdownMenuItem>*/}
{/*    <DropdownMenuItem>Team</DropdownMenuItem>*/}
{/*    <DropdownMenuItem>Subscription</DropdownMenuItem>*/}
{/*</DropdownMenuGroup>*/}