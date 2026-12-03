import { fireEvent, render, screen } from '../../test/render';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';

type Rendered = Awaited<ReturnType<typeof render>>;

function imageIn(result: Rendered) {
  const [image] = result.root!.queryAll((instance) => instance.type === 'Image');
  if (!image) throw new Error('AvatarImage did not render an Image');
  return image;
}

describe('AvatarImage', () => {
  it('reports its lifecycle, preserves image callbacks, and restores fallback while reloading', async () => {
    const onLoadingStatusChange = jest.fn();
    const onLoadStart = jest.fn();
    const onLoad = jest.fn();
    const result = await render(
      <Avatar>
        <AvatarImage
          source={{ uri: 'first.png' }}
          alt="Profile photo"
          onLoadingStatusChange={onLoadingStatusChange}
          onLoadStart={onLoadStart}
          onLoad={onLoad}
        />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    const image = imageIn(result);

    await fireEvent(image, 'loadStart');
    expect(onLoadingStatusChange).toHaveBeenLastCalledWith('loading');
    expect(onLoadStart).toHaveBeenCalledTimes(1);

    await fireEvent(image, 'load');
    expect(screen.queryByText('AL')).toBeNull();
    expect(onLoadingStatusChange).toHaveBeenLastCalledWith('loaded');
    expect(onLoad).toHaveBeenCalledTimes(1);

    await result.rerender(
      <Avatar>
        <AvatarImage
          source={{ uri: 'second.png' }}
          alt="Profile photo"
          onLoadingStatusChange={onLoadingStatusChange}
          onLoadStart={onLoadStart}
          onLoad={onLoad}
        />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    await fireEvent(imageIn(result), 'loadStart');

    expect(screen.getByText('AL')).toBeOnTheScreen();
    expect(onLoadingStatusChange).toHaveBeenLastCalledWith('loading');
  });

  // The loaded status outlived the image: with `{url && <AvatarImage />}`, clearing the url
  // left an empty circle, the fallback still hidden.
  it('shows the fallback again when the image goes away', async () => {
    const result = await render(
      <Avatar>
        <AvatarImage source={{ uri: 'first.png' }} />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    await fireEvent(imageIn(result), 'load');
    expect(screen.queryByText('AL')).toBeNull();

    await result.rerender(
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    expect(screen.getByText('AL')).toBeOnTheScreen();
  });

  it('shows the fallback for a new source until it loads', async () => {
    const result = await render(
      <Avatar>
        <AvatarImage source={{ uri: 'first.png' }} />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    await fireEvent(imageIn(result), 'load');
    expect(screen.queryByText('AL')).toBeNull();

    // No load start: a platform that skips it for a cached or quick picture.
    await result.rerender(
      <Avatar>
        <AvatarImage source={{ uri: 'second.png' }} />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    expect(screen.getByText('AL')).toBeOnTheScreen();
  });

  // Image and fallback both filled the clipped circle in a column, so the fallback sat
  // below the image, out of sight, while the picture loaded or after it failed.
  it('lays the image under the fallback rather than above it in the flow', async () => {
    const result = await render(
      <Avatar>
        <AvatarImage source={{ uri: 'first.png' }} />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    );
    expect(imageIn(result).props.className).toMatch(/\babsolute\b/);
    expect(imageIn(result).props.className).toMatch(/\binset-0\b/);
  });
});
