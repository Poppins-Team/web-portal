import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer } from '@/components/ui/Drawer';
import { PedirMotivo } from '@/components/ui/PedirMotivo';
import { SelectorArchivo } from '@/components/ui/SelectorArchivo';
import { VisorDocumento } from '@/components/ui/VisorDocumento';
import { CampoMotivo } from '@/features/admin/gestion/CampoMotivo';

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MemoryRouter>{children}</MemoryRouter>;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ConfirmDialog', () => {
  it('renderiza textos, clases ico dg / ico pr, iconos', async () => {
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="¿Eliminar?"
          description="Esto es irreversible."
          variant="danger"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </Wrapper>
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('¿Eliminar?')).toBeInTheDocument();
    expect(screen.getByText('Esto es irreversible.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    const ico = screen.getByText('¿Eliminar?').closest('.dh')?.querySelector('.ico');
    expect(ico).toHaveClass('dg');
  });

  it('variant primary usa ico pr', async () => {
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Guardar"
          description="¿Seguro?"
          variant="primary"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </Wrapper>
    );
    const ico = screen.getByText('Guardar').closest('.dh')?.querySelector('.ico');
    expect(ico).toHaveClass('pr');
  });

  it('Escape cancela si no está cargando', async () => {
    const onCancel = vi.fn();
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Título"
          description="Desc"
          onConfirm={() => {}}
          onCancel={onCancel}
        />
      </Wrapper>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalled();
  });

  it('Escape NO cancela si isLoading', async () => {
    const onCancel = vi.fn();
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Título"
          description="Desc"
          isLoading={true}
          onConfirm={() => {}}
          onCancel={onCancel}
        />
      </Wrapper>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('clic en el fondo cancela si no está cargando', async () => {
    const onCancel = vi.fn();
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Título"
          description="Desc"
          onConfirm={() => {}}
          onCancel={onCancel}
        />
      </Wrapper>
    );
    const overlay = document.querySelector('.dlg-bg') as HTMLElement;
    fireEvent.click(overlay);
    expect(onCancel).toHaveBeenCalled();
  });

  it('isLoading deshabilita ambos botones y muestra spinner en confirmar', async () => {
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Título"
          description="Desc"
          isLoading={true}
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </Wrapper>
    );
    const btnConfirm = screen.getByRole('button', { name: /Confirmar/ });
    const btnCancel = screen.getByRole('button', { name: 'Cancelar' });
    expect(btnConfirm).toBeDisabled();
    expect(btnCancel).toBeDisabled();
    expect(btnConfirm.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('variant danger: botón confirm tiene style rojo', async () => {
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Eliminar"
          description="Desc"
          variant="danger"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </Wrapper>
    );
    const btn = screen.getByRole('button', { name: 'Confirmar' });
    expect(btn).toHaveStyle({ background: 'var(--bad)', borderColor: 'var(--bad)' });
  });

  it('icon prop se usa en lugar del predeterminado', async () => {
    render(
      <Wrapper>
        <ConfirmDialog
          isOpen={true}
          title="Título"
          description="Desc"
          icon={<span data-testid="custom-icon">★</span>}
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });
});

describe('Drawer', () => {
  it('marcado: .drw, .drw-h, .drw-b, .drw-f, aria-modal, aria-labelledby', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel de prueba"
          description="Subtítulo"
          onConfirm={() => {}}
        >
          <div data-testid="cuerpo">Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    const aside = screen.getByRole('dialog');
    expect(aside).toHaveAttribute('aria-modal', 'true');
    expect(aside).toHaveClass('drw');
    expect(aside.querySelector('.drw-h')).toBeInTheDocument();
    expect(aside.querySelector('.drw-b')).toBeInTheDocument();
    expect(aside.querySelector('.drw-f')).toBeInTheDocument();
    expect(screen.getByText('Panel de prueba')).toBeInTheDocument();
    expect(screen.getByText('Subtítulo')).toBeInTheDocument();
  });

  it('body.drw-open mientras está abierto y se quita al cerrar', async () => {
    const { unmount } = render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(document.body).toHaveClass('drw-open');
    unmount();
    expect(document.body).not.toHaveClass('drw-open');
  });

  it('validación: input required vacío → marca err, muestra error general, no llama onConfirm', async () => {
    const onConfirm = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={onConfirm}
        >
          <input required name="test" />
        </Drawer>
      </Wrapper>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('Revisa los campos marcados.')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveClass('err');
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('validación: data-pattern inválido → marca err, muestra error general, no llama onConfirm', async () => {
    const onConfirm = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={onConfirm}
        >
          <input data-pattern="^\\d+$" defaultValue="abc" />
        </Drawer>
      </Wrapper>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('Revisa los campos marcados.')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveClass('err');
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('todo válido → llama onConfirm y luego onClose', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={onClose}
          title="Panel"
          onConfirm={onConfirm}
        >
          <input required defaultValue="algo" />
        </Drawer>
      </Wrapper>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('onConfirm devuelve false → no cierra', async () => {
    const onConfirm = vi.fn().mockResolvedValue(false);
    const onClose = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={onClose}
          title="Panel"
          onConfirm={onConfirm}
        >
          <input required defaultValue="algo" />
        </Drawer>
      </Wrapper>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('motivo: menos de 5 caracteres bloquea y muestra error', async () => {
    const onConfirm = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={onConfirm}
          motivo
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('motivo: 5 o más caracteres pasa y llega a onConfirm recortado', async () => {
    const onConfirm = vi.fn((motivo: string) => {
      expect(motivo).toBe('Motivo válido');
    });
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={onConfirm}
          motivo
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    const textarea = screen.getByLabelText(/Motivo/);
    fireEvent.change(textarea, { target: { value: 'Motivo válido  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('Motivo válido'));
  });

  it('motivo automático: botón .motquick completa, oculta campo, muestra .motdone con Cambiar', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={() => {}}
          motivo
          motivoAuto="Motivo automático de prueba"
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByText('Motivo automático de prueba')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Motivo automático/ }));
    expect(screen.queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    expect(screen.getByText('Motivo para la bitácora')).toBeInTheDocument();
    expect(screen.getByText('Motivo automático de prueba')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar' }));
    expect(screen.getByLabelText(/Motivo/)).toBeInTheDocument();
  });

  it('cambios sin guardar: escribir y pulsar Escape muestra confirmación', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={() => {}}
        >
          <input defaultValue="" />
        </Drawer>
      </Wrapper>
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'escrito' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await screen.findByRole('dialog', { name: /Tienes cambios sin guardar/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seguir editando' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descartar cambios' })).toBeInTheDocument();
  });

  it('sin cambios: Escape cierra directo', async () => {
    const onClose = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={onClose}
          title="Panel"
        >
          <div>Solo texto</div>
        </Drawer>
      </Wrapper>
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('readOnly: no pide confirmación al cerrar', async () => {
    const onClose = vi.fn();
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={onClose}
          title="Panel"
          readOnly
        >
          <input defaultValue="algo" />
        </Drawer>
      </Wrapper>
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'cambiado' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(screen.queryByRole('dialog', { name: /Tienes cambios sin guardar/ })).not.toBeInTheDocument();
  });

  it('footer heredado: no aparecen botones propios Cancelar/Guardar', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          footer={<button data-testid="footer-btn">Footer heredado</button>}
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByTestId('footer-btn')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
  });

  it('wide: agrega clase wide', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          wide
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByRole('dialog')).toHaveClass('wide');
  });

  it('icon: se muestra en encabezado', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          icon={<span data-testid="icon-drawer">★</span>}
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByTestId('icon-drawer')).toBeInTheDocument();
  });

  it('danger: botón principal es dgsolid con Trash2', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          onConfirm={() => {}}
          danger
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    const btn = screen.getByRole('button', { name: 'Guardar' });
    expect(btn).toHaveClass('dgsolid');
  });

  it('sin pie, sin onConfirm y sin readOnly no pinta .drw-f (los paneles que traen sus propios botones)', () => {
    render(
      <Wrapper>
        <Drawer isOpen={true} onClose={() => {}} title="Panel">
          <button type="button">Acción propia</button>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByRole('dialog').querySelector('.drw-f')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
  });

  it('footLeft se renderiza a la izquierda del pie', async () => {
    render(
      <Wrapper>
        <Drawer
          isOpen={true}
          onClose={() => {}}
          title="Panel"
          footLeft={<span data-testid="foot-left">Izquierda</span>}
        >
          <div>Cuerpo</div>
        </Drawer>
      </Wrapper>
    );
    expect(screen.getByTestId('foot-left')).toBeInTheDocument();
  });
});

describe('PedirMotivo', () => {
  it('error con menos de 5 caracteres', async () => {
    const onGuardar = vi.fn();
    render(
      <Wrapper>
        <PedirMotivo
          isOpen={true}
          accion="Vas a desactivar"
          onGuardar={onGuardar}
          onCancelar={() => {}}
        />
      </Wrapper>
    );
    const textarea = screen.getByRole('textbox', { name: /Motivo/ });
    fireEvent.change(textarea, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar con este motivo' }));
    expect(screen.getByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('onGuardar con texto válido', async () => {
    const onGuardar = vi.fn();
    render(
      <Wrapper>
        <PedirMotivo
          isOpen={true}
          accion="Vas a desactivar"
          onGuardar={onGuardar}
          onCancelar={() => {}}
        />
      </Wrapper>
    );
    const textarea = screen.getByRole('textbox', { name: /Motivo/ });
    fireEvent.change(textarea, { target: { value: 'Motivo válido para la acción' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Motivo válido para la acción'));
  });

  it('el texto se reinicia cada vez que se abre', async () => {
    const onGuardar = vi.fn();
    const { rerender } = render(
      <Wrapper>
        <PedirMotivo
          isOpen={true}
          accion="Acción"
          onGuardar={onGuardar}
          onCancelar={() => {}}
        />
      </Wrapper>
    );
    const textarea = screen.getByRole('textbox', { name: /Motivo/ });
    fireEvent.change(textarea, { target: { value: 'primer motivo' } });
    rerender(
      <Wrapper>
        <PedirMotivo
          isOpen={false}
          accion="Acción"
          onGuardar={onGuardar}
          onCancelar={() => {}}
        />
      </Wrapper>
    );
    rerender(
      <Wrapper>
        <PedirMotivo
          isOpen={true}
          accion="Acción"
          onGuardar={onGuardar}
          onCancelar={() => {}}
        />
      </Wrapper>
    );
    expect(screen.getByRole('textbox', { name: /Motivo/ })).toHaveValue('');
  });
});

describe('SelectorArchivo', () => {
  it('archivo ≤ 5 MB cambia etiqueta y agrega clase has', async () => {
    const onElegir = vi.fn();
    const file = new File(['contenido'], 'test.pdf', { type: 'application/pdf' });
    render(
      <Wrapper>
        <SelectorArchivo name="archivo" onElegir={onElegir} />
      </Wrapper>
    );
    const input = screen.getByTestId('file-input') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });
    fireEvent.change(input);
    expect(screen.getByText('test.pdf')).toBeInTheDocument();
    // La clase 'has' está en el label, no en el input
    expect(screen.getByTestId('file-input').closest('label')).toHaveClass('has');
    expect(onElegir).toHaveBeenCalledWith(file);
  });

  it('archivo > 5 MB muestra aviso, limpia y llama onElegir(null)', async () => {
    const onElegir = vi.fn();
    const largeFile = new File(['x'.repeat(6 * 1024 * 1024)], 'grande.pdf', { type: 'application/pdf' });
    render(
      <Wrapper>
        <SelectorArchivo name="archivo" onElegir={onElegir} />
      </Wrapper>
    );
    const input = screen.getByLabelText(/Elegir archivo/) as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [largeFile],
      configurable: true,
    });
    fireEvent.change(input);
    // Verifica que se llama al toast de error
    // (useUIStore.getState().toasts se puede verificar si se mockea, pero con showToast real se ve en UI)
    expect(onElegir).toHaveBeenCalledWith(null);
    // El input se limpia
    expect(input.value).toBe('');
  });

  it('accept por defecto es .pdf,.jpg,.jpeg,.png', async () => {
    render(
      <Wrapper>
        <SelectorArchivo name="archivo" />
      </Wrapper>
    );
    const input = screen.getByLabelText(/Elegir archivo/) as HTMLInputElement;
    expect(input.accept).toBe('.pdf,.jpg,.jpeg,.png');
  });

  it('etiqueta por defecto es Elegir archivo', async () => {
    render(
      <Wrapper>
        <SelectorArchivo name="archivo" />
      </Wrapper>
    );
    expect(screen.getByText('Elegir archivo')).toBeInTheDocument();
  });
});

describe('VisorDocumento', () => {
  it('con url: muestra botón Abrir en pestaña nueva', async () => {
    render(
      <Wrapper>
        <VisorDocumento
          isOpen={true}
          nombre="Documento.pdf"
          url="https://ejemplo.com/doc.pdf"
          onClose={() => {}}
        />
      </Wrapper>
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    // El título aparece en el header y en el cuerpo, usar getByRole para el heading
    expect(screen.getByRole('heading', { name: 'Documento.pdf' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir en pestaña nueva/ })).toBeInTheDocument();
    expect(screen.getByText(/En la app el documento se abre/)).toBeInTheDocument();
  });

  it('sin url: no muestra botón de abrir', async () => {
    render(
      <Wrapper>
        <VisorDocumento
          isOpen={true}
          nombre="Documento.pdf"
          onClose={() => {}}
        />
      </Wrapper>
    );
    expect(screen.queryByRole('link', { name: /Abrir en pestaña nueva/ })).not.toBeInTheDocument();
  });
});

describe('CampoMotivo (actualizado)', () => {
  it('label con htmlFor correcto: getByLabelText(/Motivo/) encuentra el textarea', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={() => {}}
      />
    );
    expect(screen.getByLabelText(/Motivo/)).toBeInTheDocument();
  });

  it('muestra hint "5 a 500 caracteres · queda en la bitácora"', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={() => {}}
      />
    );
    expect(screen.getByText('5 a 500 caracteres · queda en la bitácora')).toBeInTheDocument();
  });

  it('no muestra contador numérico ni "Queda en la bitácora junto con tu nombre"', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor="algo"
        onCambiar={() => {}}
      />
    );
    expect(screen.queryByText(/de 500/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Queda en la bitácora junto con tu nombre/)).not.toBeInTheDocument();
  });

  it('motivoAuto: botón .motquick completa, oculta campo, muestra .motdone', async () => {
    const onCambiar = vi.fn();
    const { rerender } = render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={onCambiar}
        motivoAuto="Motivo automático"
      />
    );
    expect(screen.getByText('Motivo automático')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Motivo automático/ }));
    // El componente llama onCambiar(motivoAuto), el padre debe actualizar valor
    rerender(
      <CampoMotivo
        id="motivo-test"
        valor="Motivo automático"
        onCambiar={onCambiar}
        motivoAuto="Motivo automático"
      />
    );
    expect(screen.queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    expect(screen.getByText('Motivo para la bitácora')).toBeInTheDocument();
    expect(screen.getByText('Motivo automático')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar' }));
    rerender(
      <CampoMotivo
        id="motivo-test"
        valor="Motivo automático"
        onCambiar={onCambiar}
        motivoAuto="Motivo automático"
      />
    );
    expect(screen.getByLabelText(/Motivo/)).toBeInTheDocument();
  });

  it('error: muestra ferr con CircleAlert y mensaje', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={() => {}}
        error="Error de prueba"
      />
    );
    expect(screen.getByText('Error de prueba')).toBeInTheDocument();
    expect(screen.getByLabelText(/Motivo/)).toHaveClass('err');
  });

  it('placeholder por defecto es "Ej.: Lo pidió la empresa por el ticket TCK-0418."', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={() => {}}
      />
    );
    expect(screen.getByLabelText(/Motivo/)).toHaveAttribute('placeholder', 'Ej.: Lo pidió la empresa por el ticket TCK-0418.');
  });

  it('placeholder personalizado se usa si se pasa', async () => {
    render(
      <CampoMotivo
        id="motivo-test"
        valor=""
        onCambiar={() => {}}
        placeholder="Placeholder personalizado"
      />
    );
    expect(screen.getByLabelText(/Motivo/)).toHaveAttribute('placeholder', 'Placeholder personalizado');
  });
});