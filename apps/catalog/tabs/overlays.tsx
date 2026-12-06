import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertTitle,
  AspectRatio,
  Avatar,
  AvatarFallback,
  Button,
  ButtonText,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  Label,
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  type SelectOption,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Skeleton,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  Toast,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useIconColors,
  useToast,
} from '@thewhileloop/whileui';
import { Section, Sections } from '../ui';
import { StudioMembers } from './studio-members';

export function OverlaysTab() {
  const { toast } = useToast();
  const colors = useIconColors();
  const [overlaySheetOpen, setOverlaySheetOpen] = useState(false);
  const [overlaySiblingDeleteOpen, setOverlaySiblingDeleteOpen] = useState(false);
  const [nestedOpen, setNestedOpen] = useState(false);
  const [nestedRegion, setNestedRegion] = useState<SelectOption | undefined>(undefined);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [archived, setArchived] = useState(false);
  const restore = useCallback(() => setArchived(false), []);

  return (
    <Sections>
      <Section
        title="Notices"
        subtitle="Inline status with one quiet rule; announced only when one appears"
        span="full"
      >
        <Alert
          variant="info"
          className="border-b"
          icon={<Feather aria-hidden name="info" size={18} color={colors.info} />}
        >
          <AlertTitle>Your trial ends in 3 days</AlertTitle>
          <AlertDescription>Choose a plan to keep your projects and history.</AlertDescription>
        </Alert>
        <Alert
          variant="success"
          className="border-b"
          icon={<Feather aria-hidden name="check-circle" size={18} color={colors.success} />}
        >
          <AlertTitle>Changes published</AlertTitle>
          <AlertDescription>The latest version is now visible to everyone.</AlertDescription>
        </Alert>
        <Alert
          variant="warning"
          className="border-b"
          icon={<Feather aria-hidden name="alert-triangle" size={18} color={colors.warning} />}
        >
          <AlertTitle>Payment needs attention</AlertTitle>
          <AlertDescription>
            Update the card before the subscription renews on December 2.
          </AlertDescription>
        </Alert>
        {submitFailed ? (
          // Appears after an action, so it is announced; the alert above is not.
          <Alert
            variant="destructive"
            announce
            className="border-b"
            icon={<Feather aria-hidden name="x-circle" size={18} color={colors.destructive} />}
          >
            <AlertTitle>Could not save</AlertTitle>
            <AlertDescription>Check your connection and try again.</AlertDescription>
          </Alert>
        ) : null}
        <Button
          variant="outline"
          className="self-start"
          onPress={() => setSubmitFailed((failed) => !failed)}
        >
          <ButtonText>{submitFailed ? 'Dismiss the error' : 'Save offline'}</ButtonText>
        </Button>
      </Section>

      <Section title="Toasts" subtitle="Word of something done out of sight, and a way to it">
        <View className="flex-row flex-wrap gap-2">
          <Button
            variant="outline"
            onPress={() => toast({ title: 'Link copied', description: 'Anyone with it can view.' })}
          >
            <ButtonText>Copy link</ButtonText>
          </Button>
          <Button
            variant="outline"
            onPress={() =>
              toast({
                title: 'Invoice sent to Ana Lima',
                variant: 'success',
                action: { label: 'View', onPress: () => toast({ title: 'Invoice #1042 opened' }) },
              })
            }
          >
            <ButtonText>Send invoice</ButtonText>
          </Button>
          <Button
            variant="outline"
            onPress={() =>
              toast({
                title: 'Upload failed',
                description: 'studio-tour.mov is over 25 MB.',
                variant: 'destructive',
                action: { label: 'Retry', onPress: () => toast({ title: 'Uploading again' }) },
              })
            }
          >
            <ButtonText>Upload video</ButtonText>
          </Button>
        </View>
        {/* A toast set in the page under the thread it is about, and left there until
            the reader acts on it: no timer, an Undo, and a way to dismiss it. */}
        {archived ? (
          <Toast
            toast={{
              id: 'archived',
              title: 'Thread archived',
              description: '“Venue for the spring launch” moved to Archive.',
              duration: 0,
              action: { label: 'Undo', onPress: () => toast({ title: 'Thread restored' }) },
            }}
            onDismiss={restore}
          />
        ) : (
          <Button variant="outline" className="self-start" onPress={() => setArchived(true)}>
            <ButtonText>Archive thread</ButtonText>
          </Button>
        )}
      </Section>

      <Section title="Loading" subtitle="A spinner for a wait, skeletons for a layout on its way">
        <Card>
          <CardContent className="gap-4">
            <View className="flex-row items-center gap-3">
              <Spinner size="sm" accessibilityLabel="Syncing" />
              <Text variant="label">Syncing 12 files…</Text>
            </View>
            <View className="flex-row items-center gap-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <View className="flex-1 gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </View>
            </View>
            <View className="flex-row gap-4">
              <View className="flex-1 gap-2">
                <Text variant="caption">Pulse</Text>
                <Skeleton variant="pulse" className="h-16 w-full rounded-lg" />
              </View>
              <View className="flex-1 gap-2">
                <Text variant="caption">Shimmer</Text>
                <Skeleton variant="shimmer" className="h-16 w-full rounded-lg" />
              </View>
            </View>
          </CardContent>
        </Card>
      </Section>

      <Section title="Dialogs" subtitle="A focused task, and a confirmation before something final">
        <View className="flex-row flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ButtonText>Rename project</ButtonText>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename project</DialogTitle>
                <DialogDescription>Everyone on the team sees the new name.</DialogDescription>
              </DialogHeader>
              <Input
                defaultValue="Spring launch"
                accessibilityLabel="Project name"
                className="my-4"
              />
              <DialogFooter>
                <DialogClose asChild>
                  <Button>
                    <ButtonText>Save</ButtonText>
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <ButtonText>Delete project</ButtonText>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Spring launch?</AlertDialogTitle>
                <AlertDialogDescription>
                  Its boards and files go too. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </View>
      </Section>

      <Section
        title="Sheets"
        subtitle="A full screen with a system confirm above it, and a sheet holding other overlays"
      >
        <View className="flex-row flex-wrap gap-2">
          <Button variant="outline" onPress={() => setOverlaySheetOpen(true)}>
            <ButtonText>Order details</ButtonText>
          </Button>

          <Sheet open={overlaySheetOpen} onOpenChange={setOverlaySheetOpen} maxHeight="full">
            <SheetHeader title="Order 4821" description="Two items · arriving Thursday" />
            <SheetContent>
              <View className="gap-3">
                {[
                  ['Tenmoku tall cup', '$38.00'],
                  ['Celadon rice bowl', '$42.00'],
                  ['Delivery', '$4.20'],
                ].map(([item, price]) => (
                  <View key={item} className="flex-row justify-between border-b border-border pb-3">
                    <Text className="text-foreground">{item}</Text>
                    <Text className="text-muted-foreground">{price}</Text>
                  </View>
                ))}
                <View className="flex-row justify-between">
                  <Text variant="title">Total</Text>
                  <Text variant="title">$84.20</Text>
                </View>
                <Text variant="caption">
                  Paid with the card ending 4417. Cancel before it ships and the full amount comes
                  back within five days.
                </Text>
              </View>
            </SheetContent>
            <SheetFooter>
              <Button variant="destructive" onPress={() => setOverlaySiblingDeleteOpen(true)}>
                <ButtonText>Cancel order</ButtonText>
              </Button>
            </SheetFooter>
          </Sheet>

          <AlertDialog open={overlaySiblingDeleteOpen} onOpenChange={setOverlaySiblingDeleteOpen}>
            <AlertDialogContent presentation="native">
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel order 4821?</AlertDialogTitle>
                <AlertDialogDescription>
                  You will be refunded within five days.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep order</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onPress={() =>
                    toast({ title: 'Order cancelled', description: 'Refund on its way.' })
                  }
                >
                  Cancel order
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* The trigger leaves while the sheet is open, so closing has no element to
              return focus to — the case the overlay contract names. */}
          {!nestedOpen && (
            <Button variant="outline" onPress={() => setNestedOpen(true)}>
              <ButtonText>Manage regions</ButtonText>
            </Button>
          )}
          <Sheet open={nestedOpen} onOpenChange={setNestedOpen} maxHeight="half">
            <SheetHeader title="Regions" description="Choose where to deploy, or remove one." />
            <SheetContent>
              <Select value={nestedRegion} onValueChange={setNestedRegion}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a region" />
                </SelectTrigger>
                <SelectContent className="w-full">
                  <SelectItem label="Europe" value="eu" />
                  <SelectItem label="Asia Pacific" value="apac" />
                  <SelectItem label="Americas" value="amer" />
                </SelectContent>
              </Select>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="destructive" className="mt-4 self-start">
                    <ButtonText>Remove region</ButtonText>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Remove region?</DialogTitle>
                    <DialogDescription>
                      Deployments there stop at the end of the month.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">
                        <ButtonText>Keep</ButtonText>
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button variant="destructive">
                        <ButtonText>Remove</ButtonText>
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </SheetContent>
          </Sheet>
        </View>
      </Section>

      <Section
        title="Studio members"
        subtitle="Sheets you type in, with their buttons kept above the keyboard"
      >
        <Card>
          <CardContent>
            <StudioMembers />
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Popovers and menus"
        subtitle="Anchored to what opened them; a long press opens one too"
      >
        <View className="flex-row flex-wrap gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary">
                <ButtonText>Share</ButtonText>
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <Text className="font-medium text-foreground">Share this board</Text>
              <Text className="mt-2 text-sm text-muted-foreground">
                Anyone with the link can view. Only members can edit.
              </Text>
              <PopoverClose asChild>
                <Button
                  size="sm"
                  className="mt-3 self-start"
                  onPress={() =>
                    toast({ title: 'Link copied', description: 'Anyone with it can view.' })
                  }
                >
                  <ButtonText>Copy link</ButtonText>
                </Button>
              </PopoverClose>
            </PopoverContent>
          </Popover>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" accessibilityLabel="Keyboard shortcuts">
                <Feather name="command" size={16} color={colors.foreground} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Press ⌘K to search</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <ButtonText>Workspace</ButtonText>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Acme Studio</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onPress={() => toast({ title: 'Settings' })}>
                <Text className="text-foreground">Settings</Text>
              </DropdownMenuItem>
              <DropdownMenuItem onPress={() => toast({ title: 'Members' })}>
                <Text className="text-foreground">Members</Text>
              </DropdownMenuItem>
              <DropdownMenuItem onPress={() => toast({ title: 'Billing' })}>
                <Text className="text-foreground">Billing</Text>
              </DropdownMenuItem>
              <DropdownMenuItem onPress={() => toast({ title: 'API keys' })}>
                <Text className="text-foreground">API keys</Text>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </View>

        <ContextMenu>
          <ContextMenuTrigger accessibilityLabel="Are we still on for Friday?">
            <View className="self-start rounded-xl rounded-bl-sm bg-muted px-4 py-3">
              <Text className="text-foreground">Are we still on for Friday?</Text>
              <Text variant="caption">Long press to reply or copy</Text>
            </View>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem>
              <Text className="text-foreground">Reply</Text>
            </ContextMenuItem>
            <ContextMenuItem>
              <Text className="text-foreground">Copy</Text>
            </ContextMenuItem>
            <ContextMenuItem>
              <Text className="text-foreground">Delete</Text>
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </Section>

      {disclosureSection()}

      {peopleAndMediaSection()}
    </Sections>
  );
}

/** The trigger says what a press will do: Show while the list is shut, Hide while it is open. */
function WhatsIncluded() {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="border border-border rounded-xl p-4 mt-2"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold text-foreground">What's included</Text>
        <CollapsibleTrigger className="p-2 rounded-lg active:bg-muted">
          <Text className="text-sm font-medium text-primary">{open ? 'Hide' : 'Show'}</Text>
        </CollapsibleTrigger>
      </View>
      <CollapsibleContent className="overflow-hidden">
        <View className="gap-2 mt-3">
          {[
            'Unlimited bookings and clients',
            'Card and wallet payments',
            'Reminders by email and text',
          ].map((item) => (
            <View key={item} className="flex-row items-center gap-2 p-2.5 bg-muted rounded-lg">
              <Text className="text-sm text-foreground">{item}</Text>
            </View>
          ))}
        </View>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A plain function, not a component: `Sections` must see the `Section` it returns. */
function disclosureSection() {
  return (
    <Section title="Disclosure" subtitle="Questions that open, a list that expands, and tabs">
      <Accordion type="single" collapsible aria-label="Common questions">
        <AccordionItem value="item-1">
          <AccordionTrigger>
            <Text className="text-foreground font-medium">Do bookings reach my calendar?</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text className="text-muted-foreground">
              Yes. Each booking lands in your phone&apos;s calendar within a minute, with the
              client&apos;s notes attached.
            </Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>
            <Text className="text-foreground font-medium">Can I customize the theme?</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text className="text-muted-foreground">
              Yes. Pick your colours and a typeface and upload a logo; the booking page and every
              email it sends follow them.
            </Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>
            <Text className="text-foreground font-medium">What if a client cancels?</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Text className="text-muted-foreground">
              Up to a day before, they are refunded in full. After that you decide, class by class.
            </Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <WhatsIncluded />
      <Tabs defaultValue="preview" className="mt-4" aria-label="Preview or code">
        <TabsList className="w-full">
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        <TabsContent value="preview">
          <Card>
            <CardHeader>
              <CardTitle>Book a class</CardTitle>
              <CardDescription>Print works · wheel throwing, Saturdays at 11</CardDescription>
            </CardHeader>
            <CardContent className="gap-3">
              <Label>Email</Label>
              <Input placeholder="you@example.com" />
            </CardContent>
            <CardFooter>
              <Button className="w-full">
                <ButtonText>Book a place</ButtonText>
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        <TabsContent value="code">
          <Card>
            <CardContent className="py-6">
              <Text className="text-sm text-muted-foreground font-medium">
                {
                  'Paste this where the button should appear on your site:\n\n<script src="https://book.example.com/embed.js"\n  data-studio="print-works"></script>'
                }
              </Text>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Section>
  );
}

function peopleAndMediaSection() {
  return (
    <Section
      title="People and media"
      subtitle="Avatars, a fixed aspect ratio, and a profile on hover"
    >
      <View className="flex-row items-center gap-3">
        <View className="flex-row">
          {['ML', 'JD', 'SK'].map((initials, index) => (
            <Avatar
              key={initials}
              className={
                index > 0 ? '-ml-3 border-2 border-background' : 'border-2 border-background'
              }
            >
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          ))}
        </View>
        <Text variant="caption">Maya, Jon and Sam are editing</Text>
      </View>
      <View className="w-48">
        <AspectRatio ratio={16 / 9}>
          <View className="flex-1 justify-end rounded-lg bg-muted p-2">
            <Text variant="caption">Spring launch · cover</Text>
          </View>
        </AspectRatio>
      </View>
      <HoverCard>
        <HoverCardTrigger asChild>
          <Button variant="link" className="self-start">
            <ButtonText>@maya.lin</ButtonText>
          </Button>
        </HoverCardTrigger>
        <HoverCardContent>
          <View className="flex-row gap-3">
            <Avatar>
              <AvatarFallback>ML</AvatarFallback>
            </Avatar>
            <View className="flex-1">
              <Text className="text-sm font-semibold text-foreground">Maya Lin</Text>
              <Text className="text-sm text-muted-foreground">
                Product designer at Acme Studio. Leads the spring launch.
              </Text>
            </View>
          </View>
        </HoverCardContent>
      </HoverCard>
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>
            <Text className="text-foreground text-sm">File</Text>
          </MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>Project</MenubarLabel>
            {['New Project', 'Open'].map((item) => (
              <MenubarItem key={item}>
                <Text className="text-foreground">{item}</Text>
              </MenubarItem>
            ))}
            <MenubarSeparator />
            <MenubarItem>
              <Text className="text-foreground">Export</Text>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        {[
          { label: 'Edit', items: ['Undo', 'Redo'] },
          { label: 'View', items: ['Zoom In', 'Zoom Out'] },
        ].map((menu) => (
          <MenubarMenu key={menu.label}>
            <MenubarTrigger>
              <Text className="text-foreground text-sm">{menu.label}</Text>
            </MenubarTrigger>
            <MenubarContent>
              {menu.items.map((item) => (
                <MenubarItem key={item}>
                  <Text className="text-foreground">{item}</Text>
                </MenubarItem>
              ))}
            </MenubarContent>
          </MenubarMenu>
        ))}
      </Menubar>
    </Section>
  );
}
