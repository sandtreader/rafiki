// Rafiki React Menu component
// Copyright (c) Paul Clark 2022

import React, { useState, Dispatch, SetStateAction } from 'react';
import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Icon,
} from '@mui/material';

import MenuStructure from './MenuStructure';
import MenuState from '../lib/MenuState';

type MenuProps = {
  structure: MenuStructure;
  state: MenuState;
  setState: Dispatch<SetStateAction<MenuState>>;
};

/** React folding menu component */
const Menu: React.FunctionComponent<MenuProps> = ({
  structure,
  state,
  setState,
}) => {
  // Start with the ancestors of any preselected item unfolded, so it shows
  const [opened, setOpened] = useState<{ [id: string]: boolean }>(() => {
    const initial: { [id: string]: boolean } = {};
    const parts = state.selectedItemId?.split('.') ?? [];
    for (let i = 1; i < parts.length; i++)
      initial[parts.slice(0, i).join('.')] = true;
    return initial;
  });

  // Higher-order function to handle click on a given item ID
  const clickHandlerFn =
    (fullId: string, item: MenuStructure) => (e: React.MouseEvent) => {
      if (!!item.children) {
        setOpened((opened) => {
          const newOpened = { ...opened };

          // Change the one requested
          newOpened[fullId] = !newOpened[fullId];

          // If it's now closed, close any descendants too
          if (!newOpened[fullId])
            for (let oid in newOpened)
              if (oid.startsWith(fullId)) newOpened[oid] = false;

          return newOpened;
        });
      }

      setState((state) => ({
        ...state,
        selectedItemId: fullId,
        content: item.resolveContent(),
      }));
    };

  // Recursive list generator
  const generateChildren = (
    structure: MenuStructure,
    depth: number = 0,
    parentId: string = '',
  ) => {
    return (
      <List disablePadding>
        {structure.children &&
          structure.children.map((item, index) => {
            if (item.hidden) return null;
            const childId = `${parentId}${depth ? '.' : ''}${item.id}`;
            const open = opened && opened[childId];
            const hasChildren = !!item.children;
            const current = childId === state.selectedItemId;

            return (
              <React.Fragment key={index}>
                <ListItem
                  disablePadding={depth > 0}
                  sx={depth ? undefined : { py: 0.5 }}
                  role="menuitem"
                  data-testid={`menuitem.${childId}`}
                >
                  <ListItemButton
                    sx={{ pl: depth * 4, py: 0.5 }}
                    title={childId} // todo: temp for testing
                    onClick={clickHandlerFn(childId, item)}
                    selected={current}
                  >
                    {item.icon && (
                      <ListItemIcon>
                        <Icon>{item.icon}</Icon>
                      </ListItemIcon>
                    )}
                    <ListItemText sx={depth ? { my: 0 } : undefined}>
                      {item.name}
                    </ListItemText>
                    {hasChildren && (
                      <Icon>{open ? 'expand_less' : 'expand_more'}</Icon>
                    )}
                  </ListItemButton>
                </ListItem>
                <Collapse in={open}>
                  {generateChildren(item, depth + 1, childId)}
                </Collapse>
              </React.Fragment>
            );
          })}
      </List>
    );
  };

  return generateChildren(structure);
};

export default Menu;
